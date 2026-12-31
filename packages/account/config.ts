/**
 * Projeto Supabase único, usado por todos os apps da fábrica.
 * Enquanto google e email estiverem desligados, nenhum app mostra o login.
 * A chave é a "publishable", feita para ir dentro do app. Nunca coloque aqui a "secret" ou a "service_role".
 */
export type AccountConfig={url:string;key:string;google:boolean;email:boolean};
export const accountConfig:AccountConfig={
  url:'https://iaudtvseedhlgkzsqdto.supabase.co',
  key:'sb_publishable_lvmlkgRYcyvCF69wCND1lw_xDk0EhJv',
  /** Ligar depois de configurar o provedor Google no Supabase. */
  google:false,
  /** Ligar depois de configurar o SMTP próprio. Sem ele, o Supabase só envia para a equipe do projeto. */
  email:false,
};
