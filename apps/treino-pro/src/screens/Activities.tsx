import React from 'react';
import {View} from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type {Activity,Measure} from '@appfactory/training';
import {activityKcal,activityName,kindOf,weightAt} from '@appfactory/training/activities';
import {Card,Icon,Txt} from '../ui';
import {useNav} from '../nav';
import {useTheme} from '../theme';
import {duration,kcalText,kmText,relativeDay} from '../format';

export function SportIcon({icon,size=44,plain}:{icon:string;size?:number;plain?:boolean}){
  const t=useTheme();
  const glyph=<MaterialCommunityIcons name={icon as React.ComponentProps<typeof MaterialCommunityIcons>['name']} size={plain?size:Math.round(size*.58)} color={t.text}/>;
  return plain?glyph:<View style={{width:size,height:size,borderRadius:size/2,backgroundColor:t.sunken,alignItems:'center',justifyContent:'center'}}>{glyph}</View>;
}
export function ActivityCard({activity:a,measures}:{activity:Activity;measures:Measure[]}){
  const {push}=useNav();const t=useTheme();const kcal=activityKcal(a,weightAt(measures,a.at));
  return <Card label={`Ver ${activityName(a)}, ${relativeDay(a.at)}`} onPress={()=>push({name:'activity',id:a.id})} style={{flexDirection:'row',alignItems:'center',gap:14,padding:14}}>
    <SportIcon icon={kindOf(a.kind).icon}/>
    <View style={{flex:1}}><Txt v="strong" lines={1}>{activityName(a)}</Txt><Txt v="small" muted>{[relativeDay(a.at),duration(a.seconds),a.km?kmText(a.km):'',kcal?'cerca de '+kcalText(kcal):''].filter(Boolean).join(' · ')}</Txt></View>
    <Icon name="chevron-forward" color={t.muted}/>
  </Card>;
}
