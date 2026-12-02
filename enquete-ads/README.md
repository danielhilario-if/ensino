# Enquete ADS · Aula inaugural

App de enquete por QR code para a palestra "A IA escreve o código, mas quem resolve o problema é você".
Django + SQLite no backend, React (Vite) no frontend, tudo num único container.

## Telas

| Rota | Para quê | Quando usar |
|---|---|---|
| `/` | Celular dos alunos: 3 perguntas e envio | Abre pelo QR code |
| `/telao` | QR code grande e contador ao vivo | Slide 4 |
| `/resultados` | Barras e nuvem de palavras ao vivo | Slide 15 |
| `/admin` | Ver respostas e ocultar palavras da nuvem | Durante a palestra, no celular |

As telas do telão atualizam sozinhas a cada 2 segundos.
O QR code usa o endereço em que o site está aberto, então não precisa configurar nada.

## Subir no EasyPanel (VPS Hostinger)

1. Crie um app novo no projeto, com origem pelo GitHub (suba esta pasta num repositório) ou por upload.
2. Build: **Dockerfile** (ele está na raiz).
3. Porta do app: **8000**.
4. Volume: monte um volume em **`/data`** (é onde fica o banco SQLite).
5. Variáveis de ambiente:

```
DJANGO_SECRET_KEY=troque-por-uma-chave-longa-e-aleatoria
DJANGO_ALLOWED_HOSTS=seu-dominio.com.br
DJANGO_CSRF_TRUSTED_ORIGINS=https://seu-dominio.com.br
DJANGO_SUPERUSER_USERNAME=daniel
DJANGO_SUPERUSER_PASSWORD=uma-senha-forte
```

6. Em Domains, aponte o domínio para a porta 8000 com HTTPS ligado. O EasyPanel gera o certificado.
   No DNS do domínio, crie um registro A apontando para o IP da VPS (não use redirecionamento mascarado).
7. Deploy. O container roda as migrações e cria o usuário do admin sozinho.

Para gerar a chave secreta: `python -c "import secrets; print(secrets.token_urlsafe(50))"`

## Antes da palestra

- Teste com alguns celulares, no Wi-Fi e no 4G do local.
- Apague as respostas de teste. No terminal do container, no EasyPanel:
  `python manage.py zerar_enquete --sim`
- Deixe um Mentimeter pronto como plano B.

## Moderação

Palavras da lista `backend/poll/bloqueadas.txt` entram ocultas no telão automaticamente
(a comparação é com a palavra inteira, então "computação" não é barrada).
Para tirar qualquer outra palavra da nuvem na hora, abra `/admin`, marque "palavra oculta" e salve.

## Rodar no computador

```bash
# backend
cd backend
pip install -r requirements.txt
DJANGO_DEBUG=1 python manage.py migrate
DJANGO_DEBUG=1 python manage.py runserver

# frontend (outro terminal)
cd frontend
npm install
npm run dev        # abre em http://localhost:5173 com a API do Django
npm run build      # gera o build em backend/frontend_dist
```

## Privacidade

A enquete é anônima. O celular gera um identificador aleatório só para impedir voto duplicado.
Não há login, nome, e-mail nem rastreamento.
