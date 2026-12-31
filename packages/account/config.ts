/**
 * Projeto Supabase único, usado por todos os apps da fábrica.
 * Enquanto url e key estiverem vazios, nenhum app mostra o login.
 * A chave é a "publishable", feita para ir dentro do app. Nunca coloque aqui a "secret" ou a "service_role".
 */
export type AccountConfig={url:string;key:string;google:boolean;email:boolean};
export const accountConfig:AccountConfig={
  url:'',
  key:'',
  /** Ligar depois de configurar o provedor Google no Supabase. */
  google:false,
  /** Ligar depois de configurar o SMTP próprio. Sem ele, o Supabase só envia para a equipe do projeto. */
  email:false,
};
