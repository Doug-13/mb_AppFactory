# Conta única dos apps

Uma conta serve para todos os apps. É opcional: cada app continua funcionando sem login e sem internet. Usa o Supabase, em um só projeto para a fábrica inteira.

![Telas da conta no Treino Pro](imagens/conta.png)

## O que faz hoje
- Entrar com Google, sem senha. No Treino Pro, a tela aparece uma vez ao abrir o app, com a opção de continuar sem conta. Depois, a conta fica em Ajustes.
- Entrar com um código enviado por e-mail (pronto, mas desligado).
- Sair e excluir a conta dentro do app.
- Manter a pessoa conectada quando não há internet.

**Ainda não faz cópia nem sincronização de dados.** Treinos e orçamentos continuam só no aparelho. A mesma conta vale em todos os apps, mas a pessoa entra uma vez em cada um.

Enquanto `google` e `email` estiverem desligados em `packages/account/config.ts`, o login fica escondido.

## Configuração
- Projeto **MB AppFactory** no Supabase, plano grátis, região São Paulo. O endereço e a chave pública estão em `packages/account/config.ts`, e o banco em `supabase/migrations`.
- **Google:** projeto `mb-appfactory` no [Google Cloud](https://console.cloud.google.com/auth/clients?project=mb-appfactory), com um cliente OAuth do tipo *Aplicativo da Web* que serve para todos os apps. O segredo fica só no Supabase, em [Providers](https://supabase.com/dashboard/project/iaudtvseedhlgkzsqdto/auth/providers).
- **Endereço de volta:** cada app precisa estar em Redirect URLs, na [URL Configuration](https://supabase.com/dashboard/project/iaudtvseedhlgkzsqdto/auth/url-configuration). Para o Treino Pro: `appfactory-treino-pro://conta`.
- **O Google está em modo de teste:** só entram os e-mails cadastrados em [Audience](https://console.cloud.google.com/auth/audience?project=mb-appfactory), até 100. Para abrir a todos, completar a página Branding e usar *Publish app*.
- **E-mail (desligado):** exige SMTP próprio. Sem ele o Supabase só envia para a equipe do projeto, 2 mensagens por hora. Nos modelos *Magic link or OTP* e *Confirm sign up*, trocar o link por `{{ .Token }}`. Depois, ligar `email` em `config.ts`.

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
- **Aviso esperado no Supabase:** o verificador de segurança aponta que quem está conectado pode executar `delete_my_account`. É intencional: a função não recebe parâmetros e só apaga a conta de quem chama.
- **Google pelo navegador**, e não pela biblioteca nativa: um único cliente OAuth atende todos os apps, sem cadastrar a assinatura de cada um.
- **Sessão no cofre do aparelho** (expo-secure-store), dividida em partes por causa do limite de 2048 bytes por item.
- **Papéis de academia, professor e aluno não ficam na conta.** A mesma pessoa pode ser professora em uma academia e aluna em outra, então o papel pertencerá ao vínculo com a academia, em tabela própria com RLS.

## Falta antes de publicar
- Publicar o app no Google Cloud, com página inicial e política de privacidade.
- Testar em aparelho Android com o projeto real, em especial a volta do Google para o app.
- Página na internet para pedir a exclusão da conta, exigida pela Play Store junto com a exclusão no app.
- Política de privacidade e formulário de segurança de dados citando nome e e-mail.
- No plano grátis, o projeto pausa após 1 semana sem uso. Antes do lançamento, avaliar o plano pago.
