import uuid
from typing import Literal
from fastapi import FastAPI, Depends, HTTPException
from pydantic import BaseModel, Field, model_validator
from prometheus_client import Gauge
from common import pool, lifespan, install, admin, event, business

app=FastAPI(title='Sócrates Life — Leads API',lifespan=lifespan)
install(app)
lead_count=Gauge('socrates_leads_current','Persisted leads by status',['status'])
STATES=('recebido','em_pesquisa','cotado','enviado','concluido')

def count_status(status):
    try:
        with pool.connection(timeout=2) as conn: return conn.execute('SELECT count(*) AS n FROM leads WHERE status=%s',(status,)).fetchone()['n']
    except Exception: return 0
for state in STATES: lead_count.labels(state).set_function(lambda s=state:count_status(s))

class Lead(BaseModel):
    request_id:uuid.UUID=Field(default_factory=uuid.uuid4)
    name:str=Field(default='',max_length=120)
    contact:str=Field(default='',max_length=160)
    city:str=Field(min_length=2,max_length=120)
    plan_type:Literal['individual','familiar','empresarial','odontologico']='familiar'
    priority:str=Field(default='comparar opções',max_length=100)
    ages:list[int]=Field(min_length=1,max_length=100)
    selected_plan:str=Field(default='Comparar com o corretor',max_length=120)
    demo_confirmed:bool
    @model_validator(mode='after')
    def validate_demo(self):
        if not self.demo_confirmed: raise ValueError('A demonstração usa somente dados fictícios.')
        if any(a<0 or a>120 for a in self.ages): raise ValueError('Idades devem estar entre 0 e 120.')
        return self

class Update(BaseModel):
    status:Literal['recebido','em_pesquisa','cotado','enviado','concluido']
    note:str=Field(default='',max_length=2000)
    version:int=Field(ge=0)

@app.post('/v1/leads',status_code=201)
def create(data:Lead):
    protocol='SL-'+str(data.request_id)[:8].upper()
    with pool.connection() as conn:
        row=conn.execute('''INSERT INTO leads(id,protocol,name,contact,city,plan_type,priority,ages,selected_plan)
            VALUES(%s,%s,%s,%s,%s,%s,%s,%s,%s) ON CONFLICT(id) DO NOTHING RETURNING *''',
            (data.request_id,protocol,data.name,data.contact,data.city,data.plan_type,data.priority,data.ages,data.selected_plan)).fetchone()
        if row: conn.execute('INSERT INTO events(lead_id,status,note) VALUES(%s,%s,%s)',(data.request_id,'recebido','Pedido recebido pelo site.'))
        else: row=conn.execute('SELECT * FROM leads WHERE id=%s',(data.request_id,)).fetchone()
    business.labels('leads-api','lead_received').inc()
    event('lead_received',lead_id=str(data.request_id),protocol=protocol) # No contact, names or ages in logs.
    return row

@app.get('/v1/leads',dependencies=[Depends(admin)])
def listing(q:str='',status:str='',limit:int=50):
    if len(q)>120 or status and status not in STATES or not 1<=limit<=100: raise HTTPException(400,'Filtros inválidos')
    with pool.connection() as conn:
        rows=conn.execute('''SELECT * FROM leads WHERE (%s='' OR status=%s) AND
            (%s='' OR city ILIKE %s OR protocol ILIKE %s OR selected_plan ILIKE %s OR name ILIKE %s)
            ORDER BY created_at DESC LIMIT %s''',(status,status,q,*(['%'+q+'%']*4),limit)).fetchall()
        counts=conn.execute('SELECT status,count(*) AS total FROM leads GROUP BY status').fetchall()
    for s in STATES: lead_count.labels(s).set(next((x['total'] for x in counts if x['status']==s),0))
    return {'leads':rows,'counts':counts}

@app.get('/v1/leads/{lead_id}',dependencies=[Depends(admin)])
def details(lead_id:uuid.UUID):
    with pool.connection() as conn:
        row=conn.execute('SELECT * FROM leads WHERE id=%s',(lead_id,)).fetchone()
        if not row: raise HTTPException(404,'Pedido não encontrado')
        history=conn.execute('SELECT * FROM events WHERE lead_id=%s ORDER BY created_at,id',(lead_id,)).fetchall()
    return {'lead':row,'events':history}

@app.patch('/v1/leads/{lead_id}',dependencies=[Depends(admin)])
def update(lead_id:uuid.UUID,data:Update):
    with pool.connection() as conn:
        with conn.transaction():
            current=conn.execute('SELECT * FROM leads WHERE id=%s FOR UPDATE',(lead_id,)).fetchone()
            if not current: raise HTTPException(404,'Pedido não encontrado')
            if current['version']!=data.version: raise HTTPException(409,'Reabra o pedido: outra atualização ocorreu.')
            if current['status']==data.status and not data.note.strip(): raise HTTPException(400,'Informe uma alteração ou observação.')
            row=conn.execute('UPDATE leads SET status=%s,version=version+1,updated_at=now() WHERE id=%s RETURNING *',(data.status,lead_id)).fetchone()
            conn.execute('INSERT INTO events(lead_id,status,note) VALUES(%s,%s,%s)',(lead_id,data.status,data.note.strip()))
    business.labels('leads-api','lead_updated').inc()
    event('lead_updated',lead_id=str(lead_id),status=data.status,version=row['version'])
    return row
