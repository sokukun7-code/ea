// App.js
import React, { useState, useEffect } from 'react';
import { View, Text } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import LoginScreen  from './src/screens/LoginScreen';
import StudentScreen from './src/screens/StudentScreen';
import CuratorScreen from './src/screens/CuratorScreen';
import TeacherScreen from './src/screens/TeacherScreen';
import { C } from './src/theme';

export default function App() {
  const [user, setUser]   = useState(null);
  const [lang, setLang]   = useState('ru');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const saved = await AsyncStorage.getItem('user');
        const savedLang = await AsyncStorage.getItem('lang');
        if (saved) setUser(JSON.parse(saved));
        if (savedLang) setLang(savedLang);
      } catch(e) {}
      setReady(true);
    })();
  }, []);

  const handleLogin = (u) => { setUser(u); AsyncStorage.setItem('user', JSON.stringify(u)); };
  const handleLogout = () => { setUser(null); AsyncStorage.removeItem('user'); AsyncStorage.removeItem('token'); };
  const handleSetLang = (l) => { setLang(l); AsyncStorage.setItem('lang', l); };

  if (!ready) return (
    <View style={{flex:1,backgroundColor:C.primary,alignItems:'center',justifyContent:'center'}}>
      <Text style={{color:'#fff',fontSize:22,fontWeight:'900'}}>ЕАТК</Text>
      <Text style={{color:'rgba(255,255,255,0.7)',marginTop:6}}>CollegeTrack</Text>
    </View>
  );

  if (!user) return <LoginScreen onLogin={handleLogin} lang={lang} setLang={handleSetLang}/>;

  const props = { user, lang, setLang: handleSetLang, onLogout: handleLogout };

  switch(user.role) {
    case 'student':  return <StudentScreen  {...props}/>;
    case 'curator':  return <CuratorScreen  {...props}/>;
    case 'teacher':  return <TeacherScreen  {...props}/>;
    default: return <LoginScreen onLogin={handleLogin} lang={lang} setLang={handleSetLang}/>;
  }
}
