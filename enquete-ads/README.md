# Enquete ADS · Aula inaugural

App de enquete por QR code para a palestra "A IA escreve o código, mas quem resolve o problema é você".
Django + SQLite no backend, React (Vite) no frontend, tudo num único container.

## Telas

| Rota | Para quê | Quando usar |
|---|---|---|
| `/` | Celular dos alunos: 7 perguntas e envio | Abre pelo QR code |
| `/telao` | QR code grande e contador ao vivo | Slide da enquete |
| `/resultados` | Resultados ao vivo em 3 páginas | Slide do resultado |
| `/gerenciar` | Área do organizador: login, limpar, arquivar, CSV | Antes e depois da palestra |
| `/admin` | Ver respostas, ocultar palavras e corrigir cidades | Durante a palestra, no celular |

Perguntas: cidade e estado, começando ou já trabalha, uso de IA, tipos de sistema (até 2),
setor, pesquisa/extensão no 1º ano e uma palavra sobre o curso.

Páginas de `/resultados`: 1 · Quem é a turma (perfil, IA, nuvem), 2 · De onde vocês são
(cidades e estados), 3 · O que vocês querem construir (sistemas, setores, pesquisa).
Troque de página com as setas, PageUp/PageDown, espaço (funciona com passador de slides)
ou as teclas 1, 2 e 3. Também dá para abrir direto: `/resultados?p=2`.

As telas do telão atualizam sozinhas a cada 2 segundos. No celular, a lista de cidades
vem do IBGE como sugestão; se não carregar, a pessoa digita a cidade normalmente.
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

## Área do organizador (`/gerenciar`)

No rodapé do celular há o link discreto "Área do organizador". Entre com o usuário criado por
`python manage.py createsuperuser` (no Console do app, no EasyPanel). Lá você:

- vê a **coleta ativa** e quantas respostas ela tem;
- **arquiva** a coleta (guarda as respostas) e abre uma nova, vazia; o mesmo celular pode responder de novo na coleta nova;
- **limpa** as respostas da coleta ativa (apaga de vez, com confirmação);
- vê os **resultados de coletas arquivadas** (`/resultados?coleta=ID`, só para quem está logado), baixa o **CSV** (abre no Excel) ou **exclui** a coleta;
- renomeia a coleta e abre a moderação de respostas.

O login bloqueia por 10 minutos depois de 5 senhas erradas no mesmo endereço.

## Antes da palestra

- Teste com alguns celulares, no Wi-Fi e no 4G do local.
- Apague as respostas de teste: em `/gerenciar`, use "Limpar respostas" (ou "Arquivar" se quiser guardar os testes).
  Pelo terminal do container também funciona: `python manage.py zerar_enquete --sim`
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
