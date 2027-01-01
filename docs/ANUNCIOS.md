# Anúncios (AdMob)

O pacote `packages/advertising` serve a qualquer app da fábrica. O TrainingUp é o primeiro a usar.

## Onde aparecem no TrainingUp
| Tela | Formato |
|---|---|
| Hoje, depois da dica do dia | nativo baixo |
| Dicas, depois do segundo cartão | nativo grande |
| Evolução, no histórico, depois do terceiro item | nativo baixo |
| Treino concluído, antes da lista de exercícios | nativo grande |
| Treinos e Relatório do ano, no fim da rolagem | banner |

Nunca aparecem no treino em andamento, nos formulários, em Medidas, em Passos, em Ajustes, no login, na apresentação nem na área do professor, exceto em Dicas.

## Regras
- **Teste ou real:** só com `EXPO_PUBLIC_ADS=real` e fora do modo de desenvolvimento o app usa os blocos reais. O perfil `production` do EAS liga isso. Todo o resto mostra anúncios de teste do Google. Nunca toque nos anúncios reais do próprio app: o AdMob pode suspender a conta. Para testar o build da loja, cadastre o aparelho em [Dispositivos de teste](https://apps.admob.com/v2/settings/test-devices/list).
- **Frequência:** um anúncio por lugar. Ele é mantido por 5 minutos ao trocar de tela, e o banner é pedido ao abrir a tela. Depois de uma falha, o nativo espera 1 minuto.
- **Espaço reservado:** o lugar do nativo fica guardado enquanto carrega, para não empurrar botões na hora do toque. Sem anúncio, ele some.
- **Consentimento:** o app usa a UMP do Google. No build real, sem resposta dela, não pede anúncios. Por isso é preciso publicar a mensagem de regulamentações europeias em Privacidade e mensagens, no AdMob. Onde a lei exige, Ajustes mostra "Privacidade dos anúncios".
- **Dados de saúde:** nada de treinos, medidas ou passos é enviado nos pedidos de anúncio. Não acrescente palavras-chave nem segmentação com esses dados: a política do Health Connect proíbe.
- **Classificação:** conteúdo até PG.

## Usar em outro app
1. Dependências `@appfactory/advertising` e `react-native-google-mobile-ads`, e o plugin em `app.json` com o `androidAppId` do app.
2. Um `ads.json` com os blocos `native` e `banner`, e `<AdsProvider units={units}>` em volta das telas.
3. Um cartão próprio com `useNativeAd(lugar)`, `AdFrame`, `AdText`, `AdIcon` e `AdMedia`, como em `apps/treino-pro/src/Ads.tsx`. O selo "Anúncio" é obrigatório.
4. `EXPO_PUBLIC_ADS=real` só no perfil `production`.

A biblioteca fica na versão 16.3.4, que usa o SDK 25.0.0 do Google. A partir da 16.4.0, o SDK 25.4.0 exige um Kotlin mais novo que o do Expo 54 e traz uma [falha ao abrir o app](https://developers.google.com/admob/android/rel-notes), corrigida só na 25.6.0. A 17 exige React Native 0.86. Reveja isso ao atualizar o Expo. Só há configuração para Android; no iOS, falta criar o app no AdMob e informar o `iosAppId`.
Para ver o desenho no navegador, exporte a web com `EXPO_PUBLIC_ADS=exemplo`.
