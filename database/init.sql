CREATE USER leads_app;
CREATE USER knowledge_app;
CREATE USER n8n_app;
CREATE DATABASE leads OWNER leads_app;
CREATE DATABASE knowledge OWNER knowledge_app;
CREATE DATABASE n8n OWNER n8n_app;
\connect leads
SET ROLE leads_app;
CREATE TABLE leads (
 id UUID PRIMARY KEY, protocol VARCHAR(40) UNIQUE NOT NULL,
 name VARCHAR(120) NOT NULL DEFAULT '',contact VARCHAR(160) NOT NULL DEFAULT '',
 city VARCHAR(120) NOT NULL,plan_type VARCHAR(30) NOT NULL,priority VARCHAR(100) NOT NULL,
 ages INTEGER[] NOT NULL,selected_plan VARCHAR(120) NOT NULL,
 status VARCHAR(30) NOT NULL DEFAULT 'recebido' CHECK(status IN ('recebido','em_pesquisa','cotado','enviado','concluido')),
 version INTEGER NOT NULL DEFAULT 0, created_at TIMESTAMPTZ NOT NULL DEFAULT now(),updated_at TIMESTAMPTZ
);
CREATE TABLE events(id BIGSERIAL PRIMARY KEY,lead_id UUID NOT NULL REFERENCES leads(id),status VARCHAR(30) NOT NULL,note VARCHAR(2000) NOT NULL DEFAULT '',created_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE INDEX leads_status_created ON leads(status,created_at DESC);
\connect knowledge
SET ROLE knowledge_app;
CREATE TABLE documents(id UUID PRIMARY KEY DEFAULT gen_random_uuid(),filename VARCHAR(180) NOT NULL,operator VARCHAR(120) NOT NULL,product VARCHAR(200),region VARCHAR(200),validity VARCHAR(200),pages INTEGER NOT NULL,created_at TIMESTAMPTZ NOT NULL DEFAULT now(),UNIQUE(filename,operator));
CREATE TABLE chunks(id BIGSERIAL PRIMARY KEY,document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,page INTEGER NOT NULL,content TEXT NOT NULL,search TSVECTOR GENERATED ALWAYS AS (to_tsvector('portuguese',content)) STORED);
CREATE INDEX chunks_search ON chunks USING GIN(search);
CREATE TABLE settings(key TEXT PRIMARY KEY,value TEXT NOT NULL);
CREATE TABLE conversations(id BIGSERIAL PRIMARY KEY,session_id UUID NOT NULL,question TEXT NOT NULL,answer TEXT NOT NULL,created_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE INDEX conversations_session ON conversations(session_id,created_at DESC);
