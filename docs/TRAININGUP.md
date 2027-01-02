# TrainingUp

![Telas do TrainingUp com dados de exemplo](imagens/trainingup.png)

Substitui a ficha de papel da academia. Funciona sem internet. O login guarda o histórico na conta e pode ser dispensado, com aviso de perda (veja [CONTA.md](CONTA.md)).

## Dois modos no mesmo app
- **Vou treinar**: o aluno monta os próprios treinos, usa o modelo A e B ou recebe o treino do professor.
- **Sou professor ou academia**: lista de alunos no tablet ou celular da academia, com cadastro, medidas, treinos e evolução de cada um.

O modo pode ser trocado em Ajustes sem perder dados.

## Primeira abertura
![Apresentação com fotos](imagens/onboarding.png)

Três telas de apresentação com fotos, que podem ser puladas, e a escolha entre aluno e professor. Com o celular deitado, a foto fica ao lado do texto. Origem e licença das fotos: [FOTOS.md](FOTOS.md).
- **Aluno:** nome e objetivo, como começar (receber do professor, modelo A e B ou do zero) e dias de treino com lembrete.
- **Professor ou academia:** nome, resumo em três passos e atalho para cadastrar o primeiro aluno.

Nada é gravado antes do fim, então dá para voltar e mudar as respostas.

## Marca
O logo é um T formado por uma barra com anilhas. O original está em `apps/treino-pro/assets/logo.svg`. A cor aparece em `BRAND` (src/theme.ts), nos PNGs de assets e na cor da notificação em app.json.

## Regras
- O próximo treino é o seguinte ao último concluído (A, B, A...). Fazer outro treino é permitido, e a sequência continua a partir dele. Treinos sem exercícios são pulados.
- As letras vêm da posição na lista, até o G. O histórico guarda a letra do dia.
- Cada série começa com a carga usada na última vez. Mudar a carga de uma série atualiza as seguintes que tinham o mesmo valor.
- Só as séries marcadas entram no histórico. O treino em andamento é gravado a cada toque e continua se o app for fechado.
- Cardio (esteira, bicicleta, elíptico e outros) é medido em minutos. Prancha e demais exercícios por tempo, em segundos. O histórico guarda sempre segundos.
- O histórico de cargas é ligado ao nome do exercício, por isso sobrevive à troca do treino.

## Professor e aluno em aparelhos diferentes
O professor envia uma mensagem com um código (`TRAININGUP1...`) pelo WhatsApp ou outro app. O aluno cola a mensagem e recebe treinos e medidas. O aluno pode devolver a evolução do mesmo jeito (medidas e os 12 treinos mais recentes). O código é conferido na chegada, mas **não é criptografado**: quem tiver a mensagem consegue ler os dados. As observações do professor não vão no código.

## Desenhos dos exercícios
Os exercícios da lista têm desenho próprio, com o músculo principal em vermelho. São vetores originais, gerados pelo código em `packages/training/figures.js`, sem imagens de terceiros. Cada exercício guarda só a posição inicial e a final, e por isso o mesmo desenho aparece parado nas listas e em movimento durante o treino. Exercício criado pela pessoa mostra o corpo com o grupo muscular em destaque. Um professor deve revisar as posturas antes da publicação.

## Atividades, calorias e relatório do ano
- **Atividades fora da ficha:** 21 tipos, com dia, tempo, ritmo ou tipo de jogo e, quando faz sentido, distância. Entram no histórico e na semana, mas não mudam a sequência A, B dos treinos.
- **Aparelhos de cardio:** tempo em minutos e distância opcional. O campo de carga não aparece neles.
- **Calorias:** MET x peso x horas, com os valores do [2024 Adult Compendium of Physical Activities](https://pacompendium.com). Em corrida, caminhada, bicicleta e esteira com distância, a velocidade define o MET. Sem peso registrado, não há estimativa. Na musculação, cada série conta no máximo 4 minutos. Aparece sempre como estimativa.
- **Relatório do ano:** dias ativos, tempo, distância, calorias, peso levantado, dias por mês e total por atividade. É calculado na hora a partir do histórico e pode ser compartilhado em texto.
- **Código:** regras em `packages/training/activities.js`.

## Passos
- **De onde vêm:** Health Connect, do Android, em `packages/steps`. O Google Fit não aceita apps novos. A partir do Android 14 atualizado, o próprio aparelho conta. Nos demais, um app como o Google Fit precisa enviar os passos ao Health Connect.
- **O que lê:** só o total de cada dia, ao abrir o app ou voltar a ele. Na primeira vez, até 30 dias para trás. Fica o maior total de cada dia.
- **Quem liga:** o aluno, em Hoje ou em Ajustes, neste aparelho. Não existe no modo professor e não vai no código enviado a ele.
- **Calorias:** os passos não entram na conta, para não somar duas vezes uma corrida ou a esteira.
- **Falta antes de publicar:** declarar o uso de Passos no Play Console, que pode levar alguns dias para aprovar. O toque na política, na permissão do Health Connect, abre a página dela (docs/PRIVACIDADE.md). Dados de saúde não podem ser usados para anúncios.

## Postar treino
- Aparece ao concluir um treino, ao salvar uma atividade, no histórico e no relatório do ano. Só para o aluno, não no modo professor.
- **Imagem:** foto da câmera ou da galeria, ou um cartaz com a cor do treino. Story (1080 x 1920) ou feed (1080 x 1350). No story, os dados ficam fora das faixas que o Instagram cobre.
- **Posição:** os dados do treino e os textos são arrastados com um dedo e mudam de tamanho com dois dedos ou em Tamanho. Nenhum sai da imagem. O escurecido da foto acompanha os dados e pode ser suave, forte ou nenhum.
- **Textos:** frases prontas, como "Tá pago" e "Bora!", ou um texto próprio, até 5 por imagem e em quatro aparências. As frases ficam em `PHRASES`, em `PostScreen.tsx`.
- **Dados:** a pessoa liga e desliga cada um, ou remove todos de uma vez. Calorias começam desligadas, porque são calculadas a partir do peso. Peso e medidas do corpo não são oferecidos.
- **Envio:** pelo menu do Android, para qualquer app instalado. A galeria abre pelo seletor do sistema, sem pedir acesso às fotos. No Android 8 e 9, a câmera dentro do app não abre, porque exigiria acesso ao armazenamento; a galeria funciona.
- **Duração:** um treino que ficou aberto mais de 4 horas foi esquecido. Nesse caso, a duração é estimada em até 4 minutos por série, mais o cardio, como no relatório do ano.
- **Código:** `packages/post` (`Mover.tsx` é a área de arrastar e `place.js`, as contas de posição), `src/post.ts` (dados), `src/Poster.tsx` (desenho) e `src/screens/PostScreen.tsx`.

## Dicas
Conteúdo só informativo, em `packages/training/tips.js`: dicas de treino, alimentação e descanso, e números sobre atividade física e saúde. Cada item cita e abre a fonte; os textos ficam no app e funcionam sem internet. O aluno tem uma aba e a dica do dia em Hoje; o professor abre pela lista de alunos. Um profissional deve revisar os textos antes da publicação, e os números precisam de atualização quando saírem novas edições das fontes.

## Lembretes
Agendados no próprio aparelho, sem servidor.
- **Dias de treino:** nos dias e no horário escolhidos, com o próximo treino no texto. Não toca se a pessoa já treinou no dia. A agenda cobre quatro semanas e é refeita sempre que o app abre, então os avisos param se o app ficar um mês sem uso.
- **Medidas:** a cada 15, 30 ou 60 dias, contados da última medição.
- **Fim do descanso:** com a tela do treino aberta, o app vibra. Fora dela, chega uma notificação. A partir do Android 14, o aviso pode atrasar se a pessoa não permitir alarmes exatos; a tela Lembretes tem um botão para isso.

No modo professor, só o aviso de descanso funciona. Avisos enviados de fora, como "seu professor atualizou o treino", dependem de login, sincronização e Firebase.

## Tema
Ajustes tem Do aparelho, Claro e Escuro. A escolha fica salva no aparelho.

## Nome
O app se chamava Treino Pro até 1º de janeiro de 2027. O identificador na loja é `com.douglasmello.trainingup`. A pasta `apps/treino-pro`, as chaves dos dados (`treino-pro`) e o endereço de volta do login (`appfactory-treino-pro://conta`) continuam com o nome antigo de propósito: não aparecem para quem usa, e trocá-los perderia dados salvos ou quebraria o login.

## Dados
Um registro de índice (`treino-pro:v1`), um por aluno (`treino-pro:v1:student:<id>`) e um para o treino em andamento (`treino-pro:v1:active:<id>`). Todo aluno, treino, sessão e medida tem identificador próprio, e a troca por código junta registros sem duplicar. Para quem entra com uma conta, as chaves começam com `treino-pro:v1@<conta>`, e há mais um registro com o controle da cópia (`:sync`).

## Academias
Cadastro de academias, equipe e vínculo opcional do aluno estão em [ACADEMIAS.md](ACADEMIAS.md). Matrículas, mensalidades, presença e agenda ficam para depois.

## Falta antes de publicar
Teste em aparelho Android real, política de privacidade e declaração do Health Connect. Anúncios: veja [ANUNCIOS.md](ANUNCIOS.md).

## Roteiro de aceitação
1. Professor: cadastrar aluno, registrar medidas, usar o modelo A e B, editar um exercício e enviar.
2. Aluno, em outro aparelho: receber a mensagem, começar o treino A, marcar séries, fechar o app no meio e continuar.
3. Concluir e conferir se o próximo treino é o B.
4. Repetir o A com carga maior e conferir a nova maior carga e o gráfico.
5. Enviar a evolução e receber no cadastro do aluno. Receber de novo não pode duplicar.
6. Botão voltar do Android com um treino editado e não salvo deve pedir confirmação.
7. Teclado, modo escuro, fonte grande, tablet deitado e uso sem internet.
8. Lembretes: permitir notificações, escolher o dia de hoje em um horário próximo e fechar o app. O aviso deve chegar.
9. Marcar uma série e apagar a tela. O aviso do fim do descanso deve chegar.
10. Trocar o tema para Escuro, Claro e Do aparelho, fechando e abrindo o app em cada um.
