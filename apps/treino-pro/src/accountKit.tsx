import React from 'react';
import type {AccountKit} from '@appfactory/account';
import {Button,Field,Txt} from './ui';
import {useTheme} from './theme';
/** Visual do Treino Pro para o painel de conta. */
export const accountKit:AccountKit={
  Text:({children,muted,strong,error})=>{const t=useTheme();return <Txt v={strong?'strong':'body'} muted={muted} color={error?t.danger:undefined}>{children}</Txt>;},
  Button,Field,
};
