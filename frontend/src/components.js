// src/components.js
import React from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, StyleSheet } from 'react-native';
import { C, R, S } from './theme';

const AV_MAP = {
  present:[C.successBg,C.success], absent:[C.dangerBg,C.danger],
  late:[C.warningBg,C.warning], blue:[C.primaryLight,C.primary],
  green:[C.secondaryLight,C.secondary], purple:[C.purpleBg,C.purple],
  gold:[C.goldBg,C.gold], free:[C.successBg,C.success], sick:[C.dangerBg,C.danger],
};
export function Avatar({ initials, type='blue', size=40 }) {
  const [bg,tc] = AV_MAP[type]||AV_MAP.blue;
  return <View style={{width:size,height:size,borderRadius:size/2,backgroundColor:bg,alignItems:'center',justifyContent:'center'}}>
    <Text style={{color:tc,fontSize:size*0.34,fontWeight:'800'}}>{initials}</Text>
  </View>;
}

const BDG_MAP = {
  present:[C.successBg,C.success,C.successBorder],
  absent:[C.dangerBg,C.danger,C.dangerBorder],
  late:[C.warningBg,C.warning,C.warningBorder],
  excused:[C.infoBg,C.info,C.infoBorder],
  free:[C.successBg,C.success,C.successBorder],
  sick:[C.dangerBg,C.danger,C.dangerBorder],
  conducted:[C.successBg,C.success,C.successBorder],
  replaced:[C.warningBg,C.warning,C.warningBorder],
  upcoming:[C.infoBg,C.info,C.infoBorder],
  cancelled:[C.dangerBg,C.danger,C.dangerBorder],
  ai:[C.purpleBg,C.purple,C.purpleBorder],
  replacement:[C.warningBg,C.warning,C.warningBorder],
};
export function Badge({ label, type='upcoming', small }) {
  const [bg,tc,bc] = BDG_MAP[type]||BDG_MAP.upcoming;
  return <View style={{paddingHorizontal:small?7:10,paddingVertical:small?3:5,borderRadius:R.full,backgroundColor:bg,borderWidth:0.5,borderColor:bc}}>
    <Text style={{fontSize:small?10:12,fontWeight:'700',color:tc}}>{label}</Text>
  </View>;
}

export function Card({ children, style, accent, onPress }) {
  const base = [cs.card, accent&&{borderLeftWidth:3,borderLeftColor:accent}, style];
  if (onPress) return <TouchableOpacity style={base} onPress={onPress} activeOpacity={0.8}>{children}</TouchableOpacity>;
  return <View style={base}>{children}</View>;
}

export function SecTitle({ children, right }) {
  return <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:8,marginTop:4}}>
    <Text style={cs.secTitle}>{children}</Text>{right}
  </View>;
}

export function StatBox({ value, label, color, icon }) {
  return <View style={cs.statBox}>
    {icon?<Text style={{fontSize:20,marginBottom:3}}>{icon}</Text>:null}
    <Text style={[cs.statVal,color&&{color}]}>{value}</Text>
    <Text style={cs.statLbl}>{label}</Text>
  </View>;
}

export function ProgBar({ value, max, color=C.primary }) {
  const pct = max>0?Math.min((value/max)*100,100):0;
  return <View style={cs.progBg}><View style={[cs.progFill,{width:`${pct}%`,backgroundColor:color}]}/></View>;
}

export function Divider({ style }) { return <View style={[{height:0.5,backgroundColor:C.border,marginVertical:8},style]}/>; }

export function Btn({ label, onPress, variant='primary', style, disabled }) {
  const bg = variant==='primary'?C.primary:variant==='danger'?C.danger:variant==='success'?C.secondary:C.surface2;
  const tc = variant==='outline'?C.primary:'#fff';
  const bc = variant==='outline'?C.primary:'transparent';
  return <TouchableOpacity
    style={[cs.btn,{backgroundColor:bg,borderWidth:1,borderColor:bc,opacity:disabled?0.5:1},style]}
    onPress={onPress} disabled={disabled} activeOpacity={0.85}>
    <Text style={[cs.btnTxt,{color:tc}]}>{label}</Text>
  </TouchableOpacity>;
}

export function BottomNav({ items, active, onSelect, unread }) {
  return <View style={cs.nav}>
    {items.map(item=>{
      const isOn = active===item.key;
      return <TouchableOpacity key={item.key} style={cs.navItem} onPress={()=>onSelect(item.key)}>
        <View style={{position:'relative'}}>
          <Text style={[cs.navIcon,{opacity:isOn?1:0.4}]}>{item.icon}</Text>
          {item.key==='notifs'&&unread>0&&
            <View style={cs.navBadge}><Text style={cs.navBadgeTxt}>{unread>9?'9+':unread}</Text></View>}
        </View>
        <Text style={[cs.navLbl,isOn&&cs.navLblOn]}>{item.label}</Text>
        {isOn&&<View style={cs.navDot}/>}
      </TouchableOpacity>;
    })}
  </View>;
}

export function TopBar({ title, sub, right }) {
  return <View style={cs.topBar}>
    <View style={{flex:1}}>
      <Text style={cs.topTitle} numberOfLines={1}>{title}</Text>
      {sub?<Text style={cs.topSub}>{sub}</Text>:null}
    </View>
    {right}
  </View>;
}

export function Loader({ text }) {
  return <View style={{flex:1,alignItems:'center',justifyContent:'center',gap:12}}>
    <ActivityIndicator size="large" color={C.primary}/>
    {text?<Text style={{color:C.textSub,fontSize:14}}>{text}</Text>:null}
  </View>;
}

export function Empty({ icon='📭', text }) {
  return <View style={{flex:1,alignItems:'center',justifyContent:'center',paddingVertical:50,gap:12}}>
    <Text style={{fontSize:42}}>{icon}</Text>
    <Text style={{fontSize:14,color:C.textSub,textAlign:'center'}}>{text}</Text>
  </View>;
}

export function LangSwitch({ lang, setLang }) {
  return <View style={{flexDirection:'row',gap:4}}>
    {['ru','kz'].map(l=>(
      <TouchableOpacity key={l} onPress={()=>setLang(l)}
        style={{paddingHorizontal:9,paddingVertical:4,borderRadius:R.full,
          backgroundColor:lang===l?C.primary:C.surface2,
          borderWidth:0.5,borderColor:lang===l?C.primary:C.border}}>
        <Text style={{fontSize:10,fontWeight:'800',color:lang===l?'#fff':C.textSub}}>{l.toUpperCase()}</Text>
      </TouchableOpacity>
    ))}
  </View>;
}

const cs = StyleSheet.create({
  card:{backgroundColor:C.surface,borderRadius:R.lg,padding:14,marginBottom:10,borderWidth:0.5,borderColor:C.border,...S.sm},
  secTitle:{fontSize:11,fontWeight:'700',color:C.textSub,textTransform:'uppercase',letterSpacing:0.8},
  statBox:{flex:1,backgroundColor:C.surface2,borderRadius:R.md,padding:12,alignItems:'center',borderWidth:0.5,borderColor:C.border},
  statVal:{fontSize:24,fontWeight:'900',color:C.text},
  statLbl:{fontSize:10,color:C.textSub,marginTop:2,textAlign:'center',fontWeight:'500'},
  progBg:{height:5,backgroundColor:C.border,borderRadius:3,overflow:'hidden'},
  progFill:{height:'100%',borderRadius:3},
  btn:{borderRadius:R.md,padding:14,alignItems:'center'},
  btnTxt:{fontSize:14,fontWeight:'700'},
  nav:{flexDirection:'row',backgroundColor:C.surface,borderTopWidth:0.5,borderTopColor:C.border,paddingBottom:22,paddingTop:8},
  navItem:{flex:1,alignItems:'center',gap:3},
  navIcon:{fontSize:22},
  navLbl:{fontSize:10,color:C.textSub,fontWeight:'500'},
  navLblOn:{color:C.primary,fontWeight:'700'},
  navDot:{width:4,height:4,borderRadius:2,backgroundColor:C.primary},
  navBadge:{position:'absolute',top:-4,right:-6,backgroundColor:C.danger,borderRadius:99,minWidth:16,height:16,alignItems:'center',justifyContent:'center',paddingHorizontal:3},
  navBadgeTxt:{fontSize:9,color:'#fff',fontWeight:'700'},
  topBar:{backgroundColor:C.surface,paddingHorizontal:16,paddingVertical:12,borderBottomWidth:0.5,borderBottomColor:C.border,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  topTitle:{fontSize:17,fontWeight:'800',color:C.text},
  topSub:{fontSize:12,color:C.textSub,marginTop:1},
});
