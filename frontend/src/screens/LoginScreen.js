// src/screens/LoginScreen.js
import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, SafeAreaView, StatusBar, StyleSheet, KeyboardAvoidingView, Platform, Alert, ScrollView } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API } from '../api';
import { C, R, S } from '../theme';

export default function LoginScreen({ onLogin, lang, setLang }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);

  const doLogin = async () => {
    if (!username.trim() || !password.trim()) {
      Alert.alert('', lang==='ru'?'Заполните все поля':'Барлық өрістерді толтырыңыз');
      return;
    }
    setLoading(true);
    try {
      const res = await API.login(username.trim().toLowerCase(), password.trim());
      await AsyncStorage.setItem('token', res.token);
      await AsyncStorage.setItem('user', JSON.stringify(res.user));
      onLogin(res.user);
    } catch(e) {
      Alert.alert('Қате / Ошибка', e.message || 'Неверный логин или пароль');
    } finally { setLoading(false); }
  };

  const hints = [
    {role: lang==='ru'?'Куратор':'Куратор',    login:'kuralai',     pass:'kuralai123'},
    {role: lang==='ru'?'Студент':'Студент',    login:'rasul.sop',   pass:'rasul123'},
    {role: lang==='ru'?'Учитель':'Мұғалім',    login:'begazimov',   pass:'begazim123'},
    {role: lang==='ru'?'Админ':'Әкімші',       login:'admin',       pass:'admin2025'},
  ];

  return (
    <SafeAreaView style={s.safe}>
      <StatusBar barStyle="light-content" backgroundColor={C.primary}/>
      <View style={s.header}>
        <View style={s.logo}><Text style={s.logoTxt}>ЕАТК</Text></View>
        <Text style={s.college}>Евразийский Агро-Технический Колледж</Text>
        <Text style={s.appName}>CollegeTrack</Text>
        <View style={{flexDirection:'row',gap:10,marginTop:14}}>
          {['ru','kz'].map(l=>(
            <TouchableOpacity key={l} onPress={()=>setLang(l)}
              style={[s.langBtn, lang===l&&s.langBtnOn]}>
              <Text style={[s.langTxt, lang===l&&s.langTxtOn]}>{l==='ru'?'🇷🇺 RU':'🇰🇿 ҚЗ'}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':undefined} style={{flex:1}}>
        <ScrollView style={s.form} contentContainerStyle={{padding:20,paddingBottom:40}}>
          <Text style={s.formTitle}>{lang==='ru'?'Войти в систему':'Жүйеге кіру'}</Text>

          <View style={s.inputWrap}>
            <Text style={s.label}>{lang==='ru'?'Логин':'Логин'}</Text>
            <TextInput style={s.input} value={username} onChangeText={setUsername}
              placeholder={lang==='ru'?'Введите логин':'Логинді енгізіңіз'}
              placeholderTextColor={C.textLight} autoCapitalize="none" autoCorrect={false}/>
          </View>

          <View style={s.inputWrap}>
            <Text style={s.label}>{lang==='ru'?'Пароль':'Құпия сөз'}</Text>
            <View style={{position:'relative'}}>
              <TextInput style={s.input} value={password} onChangeText={setPassword}
                placeholder={lang==='ru'?'Введите пароль':'Құпия сөзді енгізіңіз'}
                placeholderTextColor={C.textLight} secureTextEntry={!showPass}/>
              <TouchableOpacity onPress={()=>setShowPass(!showPass)}
                style={{position:'absolute',right:14,top:14}}>
                <Text style={{fontSize:16}}>{showPass?'🙈':'👁️'}</Text>
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity style={[s.loginBtn, loading&&{opacity:0.7}]} onPress={doLogin} disabled={loading}>
            <Text style={s.loginBtnTxt}>{loading?(lang==='ru'?'Вход...':'Кіру...'):(lang==='ru'?'Войти':'Кіру')}</Text>
          </TouchableOpacity>

          {/* Demo hints */}
          <Text style={s.hintsTitle}>{lang==='ru'?'Демо-доступы:':'Демо кіру:'}</Text>
          {hints.map((h,i)=>(
            <TouchableOpacity key={i} onPress={()=>{setUsername(h.login);setPassword(h.pass);}}
              style={s.hintBtn}>
              <Text style={s.hintRole}>{h.role}</Text>
              <Text style={s.hintLogin}>{h.login} / {h.pass}</Text>
            </TouchableOpacity>
          ))}

          <Text style={s.ipNote}>
            ⚠️ {lang==='ru'
              ?'Перед входом убедись что сервер запущен и IP в src/api.js совпадает с IP компьютера'
              :'Кіру алдында сервер іске қосылғанын және src/api.js файлындағы IP компьютер IP-мен сәйкес келетінін тексер'}
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe:{flex:1,backgroundColor:C.primary},
  header:{alignItems:'center',paddingTop:28,paddingBottom:26,paddingHorizontal:20},
  logo:{width:70,height:70,borderRadius:18,backgroundColor:'rgba(255,255,255,0.2)',alignItems:'center',justifyContent:'center',marginBottom:12,borderWidth:2,borderColor:'rgba(255,255,255,0.35)'},
  logoTxt:{color:'#fff',fontSize:18,fontWeight:'900'},
  college:{fontSize:12,color:'rgba(255,255,255,0.75)',textAlign:'center',marginBottom:4},
  appName:{fontSize:26,fontWeight:'900',color:'#fff'},
  langBtn:{paddingHorizontal:16,paddingVertical:7,borderRadius:R.full,borderWidth:1.5,borderColor:'rgba(255,255,255,0.4)',backgroundColor:'rgba(255,255,255,0.1)'},
  langBtnOn:{backgroundColor:'#fff',borderColor:'#fff'},
  langTxt:{fontSize:13,fontWeight:'700',color:'rgba(255,255,255,0.85)'},
  langTxtOn:{color:C.primary},
  form:{flex:1,backgroundColor:C.bg,borderTopLeftRadius:24,borderTopRightRadius:24},
  formTitle:{fontSize:20,fontWeight:'800',color:C.text,marginBottom:20},
  inputWrap:{marginBottom:14},
  label:{fontSize:12,fontWeight:'700',color:C.textSub,marginBottom:6,textTransform:'uppercase',letterSpacing:0.5},
  input:{backgroundColor:C.surface,borderRadius:R.md,paddingHorizontal:14,paddingVertical:13,fontSize:15,color:C.text,borderWidth:0.5,borderColor:C.border},
  loginBtn:{backgroundColor:C.primary,borderRadius:R.md,padding:15,alignItems:'center',marginTop:8},
  loginBtnTxt:{color:'#fff',fontSize:16,fontWeight:'800'},
  hintsTitle:{fontSize:12,fontWeight:'700',color:C.textSub,marginTop:24,marginBottom:10,textTransform:'uppercase'},
  hintBtn:{backgroundColor:C.surface,borderRadius:R.md,padding:12,marginBottom:8,borderWidth:0.5,borderColor:C.border,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  hintRole:{fontSize:13,fontWeight:'700',color:C.primary},
  hintLogin:{fontSize:12,color:C.textSub},
  ipNote:{fontSize:11,color:C.warning,marginTop:20,lineHeight:17,backgroundColor:C.warningBg,padding:12,borderRadius:R.md,borderWidth:0.5,borderColor:C.warningBorder},
});
