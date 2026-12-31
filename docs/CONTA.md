# Conta única dos apps

Uma conta serve para todos os apps. É opcional: cada app continua funcionando sem login e sem internet. Usa o Supabase, em um só projeto para a fábrica inteira.

![Telas da conta no Treino Pro](imagens/conta.png)

## O que faz hoje
- Entrar com Google ou com um código enviado por e-mail, sem senha.
- Sair e excluir a conta dentro do app.
- Manter a pessoa conectada quando não há internet.

**Ainda não faz cópia nem sincronização de dados.** Treinos e orçamentos continuam só no aparelho. A mesma conta vale em todos os apps, mas a pessoa entra uma vez em cada um.

Enquanto `url` e `key` estiverem vazios em `packages/account/config.ts`, o login fica escondido.

## Ativar (uma vez só)
1. Criar um projeto em supabase.com. A região São Paulo deixa os dados no Brasil.
2. Em SQL Editor, executar `supabase/migrations/20261231140000_conta.sql`. Ele cria a função de excluir a própria conta.
3. Em Authentication, URL Configuration, incluir em Redirect URLs: `appfactory-treino-pro://conta`.
4. **Google:** no Google Cloud, criar a tela de consentimento e um cliente OAuth do tipo *Aplicativo da Web*, com o endereço de retorno que o Supabase mostra no provedor Google. Colar o ID e o segredo no Supabase, nunca no repositório. O mesmo cliente serve para todos os apps.
5. **E-mail:** configurar um SMTP próprio. Sem ele o Supabase só envia para a equipe do projeto, 2 mensagens por hora. Nos modelos *Magic link or OTP* e *Confirm sign up*, trocar o link por `{{ .Token }}`.
6. Preencher `url` e `key` (a chave *publishable*) em `packages/account/config.ts` e ligar `google` e `email` conforme o que foi configurado.

Dá para começar só com o Google e deixar o e-mail para depois.

## Usar em outro app
1. No `package.json` do app: `@appfactory/account`, `@appfactory/ui`, `expo-secure-store`, `expo-crypto` e `expo-web-browser`, nas versões do Treino Pro.
2. No `app.json`: `"scheme": "appfactory-<slug>"` e os plugins `expo-secure-store` e `expo-web-browser`.
3. Incluir `appfactory-<slug>://conta` nas Redirect URLs do Supabase.
4. No código:

```tsx
<AccountProvider scheme="appfactory-orcamento-pro">
  <App/>
</AccountProvider>

// Na tela de ajustes, dentro de um Card
<AccountPanel intro="Entre com a mesma conta em todos os nossos apps." dataNote="Seus orçamentos ficam só neste aparelho."/>
```

`AccountPanel` usa os componentes de `packages/ui`. Um app com visual próprio passa os seus em `kit`, como o Treino Pro. `useAccount()` dá acesso ao usuário e ao cliente do Supabase.

## Decisões
- **Google pelo navegador**, e não pela biblioteca nativa: um único cliente OAuth atende todos os apps, sem cadastrar a assinatura de cada um.
- **Sessão no cofre do aparelho** (expo-secure-store), dividida em partes por causa do limite de 2048 bytes por item.
- **Papéis de academia, professor e aluno não ficam na conta.** A mesma pessoa pode ser professora em uma academia e aluna em outra, então o papel pertencerá ao vínculo com a academia, em tabela própria com RLS.

## Falta antes de publicar
- Testar em aparelho Android com o projeto real, em especial a volta do Google para o app.
- Página na internet para pedir a exclusão da conta, exigida pela Play Store junto com a exclusão no app.
- Política de privacidade e formulário de segurança de dados citando nome e e-mail.
- No plano grátis, o projeto pausa após 1 semana sem uso. Antes do lançamento, avaliar o plano pago.
