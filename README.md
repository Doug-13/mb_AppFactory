# AppFactory v0.1.0

Monorepo de aplicativos React Native + Expo + TypeScript. Estrutura para onze produtos, com dois já funcionais: **Orçamento Pro** e **TrainingUp**.

## O que está disponível nesta versão

- 11 projetos Expo com identificadores Android/iOS separados e configuração EAS.
- Orçamento Pro: criar, editar, listar e excluir orçamentos; cliente por orçamento; itens, quantidades, preços e desconto; status; dados comerciais; armazenamento local SQLite; PDF e compartilhamento nativo.
- TrainingUp: ficha de treino digital para o aluno sozinho ou para professor/academia com vários alunos. Veja docs/TRAININGUP.md.
- Cinco bibliotecas compartilhadas: training (regras do TrainingUp), core (cálculos, formatação e HTML), ui (componentes e tema), database (persistência JSON sobre SQLite), documents (PDF/compartilhamento).
- Os outros nove aplicativos são esqueletos executáveis de desenvolvimento, sem suas funcionalidades comerciais. Não devem ser publicados.
- Não há servidor, login, publicidade, compras Premium, sincronização, catálogo independente de clientes/produtos, relatórios ou emissão de recibos nesta versão.

## Pré-requisitos

- Windows 11, PowerShell e Node.js >= 20.19.4 (recomendado Node 22 LTS).
- npm e Git (para versionamento).
- Android Studio e SDK Android para compilação local; para Expo Go, use um cliente compatível com SDK 54. Caso não esteja disponível, gere um development build/APK.
- A versão Expo SDK 54 foi escolhida como base estável da entrega. Antes de publicar, validar requisitos de SDK/Android target vigentes, atualizar dependências se necessário e testar em dispositivo.

## Instalação

Extraia o ZIP em uma pasta estável (por exemplo C:\Projetos\AppFactory) e abra PowerShell na raiz.

```powershell
Get-ChildItem .\scripts -Filter *.ps1 | Unblock-File
.\scripts\Instalar.ps1
.\scripts\Testar.ps1
.\scripts\Iniciar-App.ps1 -App orcamento-pro
```

Se a política de execução impedir os scripts, execute somente na sessão atual:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
```

Use o QR do Expo com um cliente compatível na mesma rede. Para Android local, quando Android Studio estiver configurado:

```powershell
npm run android -w @appfactory/orcamento-pro
```

Não precisa executar `npm install` dentro de cada aplicativo; tudo é instalado na raiz. O lockfile fixa as versões da entrega.

## Outros aplicativos

```powershell
.\scripts\Iniciar-App.ps1 -App pdf-pocket
.\scripts\Iniciar-App.ps1 -App image-tools
```

Cada projeto possui `app.json`, `eas.json`, Metro, TypeScript e ponto de entrada. Os nove esqueletos exibem apenas uma identificação de desenvolvimento.

## APK para teste

```powershell
.\scripts\Gerar-APK.ps1 -App orcamento-pro
```

O EAS poderá solicitar login Expo, criação/vinculação do projeto e credenciais de assinatura. O serviço está sujeito a cotas e custos. A configuração de credenciais pertence ao responsável pelo app e não está incluída. O script restringe o build ao MVP.

## AAB

O perfil production está preparado, mas este MVP **não está pronto para publicar**. Primeiro validar em aparelho real, ajustar identificadores definitivos, ícones, permissões, assinatura, privacidade, formulário de segurança de dados e política da Play Store. Quando estiver pronto:

```powershell
.\scripts\Gerar-AAB.ps1 -App orcamento-pro -Confirmar
```

## Validação

```powershell
npm test
npm run typecheck
npm run validate
npm run export -w @appfactory/orcamento-pro
```

O comando export gera bundle JavaScript e não substitui a compilação APK nem testes em dispositivo Android.

## Versionamento Git

Crie um repositório vazio e privado chamado AppFactory no GitHub, então execute na raiz:

```powershell
git init -b main
git add .
git commit -m "feat: estrutura AppFactory v0.1.0 e MVP Orçamento Pro"
git remote add origin https://github.com/SEU-USUARIO/AppFactory.git
git push -u origin main
```

Não publique arquivos de assinatura, credenciais ou dados privados. O .gitignore exclui node_modules, builds, arquivos de ambiente e chaves.

## Próximas versões

1. Orçamento Pro: cadastro reutilizável de clientes/produtos, recibos, logotipo, backup e refinamento da experiência.
2. PDF Pocket: imagens para PDF, organização de páginas e exportação.
3. Image Tools: compressão, redimensionamento e exportação.
4. Monetização compartilhada: AdMob (com consentimento e IDs de teste) e Google Play Billing (com validação de compras e restauração).
5. Demais aplicativos e internacionalização.

Veja docs/ARQUITETURA.md e CHANGELOG.md.
