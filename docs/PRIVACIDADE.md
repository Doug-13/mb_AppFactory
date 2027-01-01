# Privacidade

## Páginas
Ficam em `site/trainingup/`: `privacidade.html` (política) e `excluir-conta.html` (exclusão de conta e dados, exigida pelo Google Play). Estão no ar pelo GitHub Pages, e os endereços ficam em `apps/treino-pro/privacy.json`:

- https://doug-13.github.io/mb_AppFactory/trainingup/privacidade.html
- https://doug-13.github.io/mb_AppFactory/trainingup/excluir-conta.html

O Pages publica o branch `gh-pages`, que tem só o conteúdo de `site/`. Não apague esse branch: o app e a Play Store dependem dele. Ao mudar uma página, edite em `site/` e leve a mudança para lá. Ao mudar a política, atualize também a data no início. Se o endereço mudar, troque em `privacy.json` e em `app.json`. Um teste confere se os dois batem.

## Onde o app mostra a política
- No login, junto da idade mínima, e em Ajustes, Onde ficam os dados.
- Na tela Passos e na permissão do Health Connect. O plugin `packages/steps/plugin.js` cria uma tela Android que só abre o endereço da política. Ele substitui o plugin de `react-native-health-connect`, em que esse toque abria o app.

## Autorização para medidas
Peso, gordura corporal e circunferências podem ser dados de saúde. O app pede autorização antes do primeiro registro e antes de aceitar medidas que chegam por código. Sem ela, o código entra sem as medidas.

- O professor confirma que o aluno autorizou. A própria pessoa autoriza as suas.
- A resposta fica no cadastro, em `consent`, com data, autor e versão do texto, e segue para a conta. Ao mudar o sentido do texto, aumente `VERSION` em `packages/training/consent.js` para o app perguntar de novo.
- Em Medidas, dá para apagar tudo e retirar a autorização. Registros antigos, sem autorização, mostram um aviso para autorizar ou apagar.

## Pedidos por e-mail
O prazo prometido é de 15 dias. Para excluir uma conta, confirme que o pedido veio do e-mail dela e apague o usuário em Authentication, Users, no Supabase. O histórico, os vínculos e as academias da pessoa saem junto.
