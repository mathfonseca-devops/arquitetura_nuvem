# Adaptador n8n local, opcional

O atendimento e as três camadas funcionam sem n8n. O workflow deste diretório demonstra como uma ferramenta de automação pode consumir a API de conhecimento sem acessar diretamente o banco do microsserviço.

```powershell
node scripts/manage.mjs n8n
```

Abra http://localhost:5679. No primeiro acesso, o próprio responsável cadastra a conta proprietária. Não reutilize a senha da instância publicada no Railway. A chave de criptografia desta instância é gerada no `.env` local.

No editor, use **Import from File** para importar `consulta-local.json`. O desenho contém Webhook → HTTP Request para `http://knowledge-api:8000/v1/chat`. O JSON enviado deve conter `message` e, opcionalmente, `session_id` UUID. Use a URL de teste enquanto o fluxo aguarda execução. Publique apenas se quiser uma URL de produção nessa instância local. Nenhuma credencial Gemini está embutida no workflow: o provedor fica na Knowledge API.

O n8n usa um banco PostgreSQL próprio, volume persistente e porta distinta de outras instalações. A imagem opcional usa `latest`; registre o digest da versão escolhida e fixe-a antes de produção. A configuração HTTP sem secure cookie é exclusiva de localhost. O perfil não configura conta do usuário, WhatsApp nem credenciais externas automaticamente.
