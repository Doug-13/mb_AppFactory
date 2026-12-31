# Relatório de validação — v0.1.0

Ambiente Linux, Node v24.24.0, npm 11.21.3, Expo 54.0.38.
- Instalação npm: OK; lockfile gerado (avisos de dependências transitivas descontinuadas).
- 27 testes automatizados Node: aprovados, incluindo cálculos, descontos, valores extremos, entradas inválidas, escape de HTML, configuração dos dez apps e gerador idempotente.
- TypeScript: OK nos dez projetos.
- expo install --check do Orçamento Pro: dependências compatíveis.
- Bundle Android Metro/Hermes do Orçamento Pro: OK (602 módulos, 1,84 MB).
- Bundle Android Metro/Hermes do esqueleto PDF Pocket: OK (579 módulos, 1,74 MB).

Não testado: execução em dispositivo Android/iOS, geração e compartilhamento efetivos de PDF, persistência SQLite em aparelho real, scripts PowerShell em Windows, builds APK/AAB e publicação. O ambiente não tem Android SDK/adb configurados. Não existe instalação executável nesta entrega, apenas código-fonte e scripts.

A verificação de HTML testa a composição do documento, não o renderizador nativo. Utilize o roteiro de aceitação em ARQUITETURA.md.
