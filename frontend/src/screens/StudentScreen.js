// src/screens/StudentScreen.js
import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, SafeAreaView, StatusBar, StyleSheet, Modal, RefreshControl, Alert } from 'react-native';
import { API } from '../api';
import { C, R } from '../theme';
import { Card, Badge, SecTitle, StatBox, BottomNav, ProgBar, Divider, Btn, LangSwitch, Loader, Empty, Avatar } from '../components';

const DAYS_RU = ['Понедельник','Вторник','Среда','Четверг','Пятница'];
const DAYS_KZ = ['Дүйсенбі','Сейсенбі','Сәрсенбі','Бейсенбі','Жұма'];
const DAYS_KEY = ['Дүйсенбі/Понедельник','Сейсенбі/Вторник','Сәрсенбі/Среда','Бейсенбі/Четверг','Жұма/Пятница'];

export default function StudentScreen({ user, lang, setLang, onLogout }) {
  const [nav, setNav] = useState('home');
  const [schedule, setSchedule] = useState({});
  const [myAttendance, setMyAttendance] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [dayIdx, setDayIdx] = useState(new Date().getDay()-1 < 0 ? 0 : new Date().getDay()-1 > 4 ? 4 : new Date().getDay()-1);
  const [marked, setMarked] = useState(false);
  const [qrModal, setQrModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const DAYS = lang==='ru' ? DAYS_RU : DAYS_KZ;
  const unread = notifications.filter(n=>!n.read).length;

  const load = useCallback(async () => {
    try {
      const [sched, att, notifs] = await Promise.all([
        API.getSchedule(), API.myAttendance(), API.getNotifications()
      ]);
      setSchedule(sched);
      setMyAttendance(att);
      setNotifications(notifs);
      const today = new Date().toISOString().split('T')[0];
      setMarked(att.some(a => a.date === today && a.status === 'present'));
    } catch(e) { Alert.alert('Ошибка', e.message); }
    finally { setLoading(false); setRefreshing(false); }
  }, []);

  useEffect(() => { load(); }, []);

  const doMarkMe = async () => {
    try {
      await API.markMe();
      setMarked(true);
      Alert.alert('✅', lang==='ru'?'Вы отмечены! Куратор уведомлён.':'Белгіленді! Куратор хабарланды.');
      load();
    } catch(e) { Alert.alert('Ошибка', e.message); }
  };

  const readNotif = async (id) => {
    await API.readNotif(id);
    setNotifications(prev => prev.map(n => n.id===id?{...n,read:true}:n));
  };

  const todayLessons = schedule[DAYS_KEY[dayIdx]] || [];
  const presentCount = myAttendance.filter(a=>a.status==='present').length;
  const totalCount = myAttendance.length;
  const pct = totalCount > 0 ? Math.round((presentCount/totalCount)*100) : 0;

  const navItems = [
    {key:'home', icon:'🏠', label:lang==='ru'?'Главная':'Басты'},
    {key:'schedule', icon:'📅', label:lang==='ru'?'Расписание':'Кесте'},
    {key:'attendance', icon:'✅', label:lang==='ru'?'Посещаемость':'Қатысу'},
    {key:'notifs', icon:'🔔', label:lang==='ru'?'Уведомления':'Хабарлама'},
    {key:'profile', icon:'👤', label:lang==='ru'?'Профиль':'Профиль'},
  ];

  if (loading) return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}><Loader text={lang==='ru'?'Загрузка...':'Жүктелуде...'}/></SafeAreaView>;

  return (
    <SafeAreaView style={s.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={C.surface}/>
      <View style={s.topBar}>
        <View>
          <Text style={s.topTitle}>👋 {user.name.split(' ')[0]}</Text>
          <Text style={s.topSub}>ПО-112 · ЕАТК</Text>
        </View>
        <View style={{flexDirection:'row',gap:8,alignItems:'center'}}>
          <LangSwitch lang={lang} setLang={setLang}/>
        </View>
      </View>

      {/* HOME */}
      {nav==='home' && (
        <ScrollView style={s.scroll} showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={()=>{setRefreshing(true);load();}} colors={[C.primary]}/>}>

          {/* QR + Отметка */}
          <Card style={[marked&&{borderColor:C.success,borderWidth:1.5}]}>
            <View style={{flexDirection:'row',gap:14,alignItems:'center'}}>
              <TouchableOpacity onPress={()=>setQrModal(true)} style={s.qrBox}>
                <Text style={{fontSize:44}}>⬛</Text>
                <Text style={{fontSize:9,color:C.primary,fontWeight:'700',marginTop:2}}>QR КОД</Text>
              </TouchableOpacity>
              <View style={{flex:1}}>
                <Text style={{fontSize:15,fontWeight:'800',color:C.text}}>{lang==='ru'?'Мой QR-код':'Менің QR-кодым'}</Text>
                <Text style={{fontSize:12,color:C.textSub,marginTop:2}}>{user.name}</Text>
                <Text style={{fontSize:11,color:C.textSub}}>ПО-112 · ЕАТК</Text>
                <View style={{marginTop:10}}>
                  {marked
                    ? <View style={{backgroundColor:C.successBg,paddingHorizontal:14,paddingVertical:7,borderRadius:R.full,alignSelf:'flex-start',borderWidth:0.5,borderColor:C.successBorder}}>
                        <Text style={{fontSize:13,fontWeight:'800',color:C.success}}>✓ {lang==='ru'?'Отмечен сегодня!':'Бүгін белгіленді!'}</Text>
                      </View>
                    : <TouchableOpacity onPress={doMarkMe} style={{backgroundColor:C.primary,paddingHorizontal:14,paddingVertical:9,borderRadius:R.md,alignSelf:'flex-start'}}>
                        <Text style={{color:'#fff',fontSize:13,fontWeight:'700'}}>{lang==='ru'?'📍 Отметиться':'📍 Белгілеу'}</Text>
                      </TouchableOpacity>
                  }
                </View>
              </View>
            </View>
          </Card>

          {/* Сегодня */}
          <SecTitle>{lang==='ru'?'Сегодня — Понедельник':'Бүгін — Дүйсенбі'}</SecTitle>
          {(schedule[DAYS_KEY[new Date().getDay()-1 < 0 ? 0 : new Date().getDay()-1 > 4 ? 4 : new Date().getDay()-1]] || []).filter(l=>l.subject_ru).slice(0,3).map((l,i)=>(
            <Card key={i}>
              <View style={{flexDirection:'row',alignItems:'center',gap:10}}>
                <View style={{width:48,height:48,backgroundColor:C.primaryLight,borderRadius:R.md,alignItems:'center',justifyContent:'center'}}>
                  <Text style={{fontSize:11,fontWeight:'800',color:C.primary,textAlign:'center'}}>{l.time.split('-')[0]}</Text>
                </View>
                <View style={{flex:1}}>
                  <Text style={{fontSize:14,fontWeight:'700',color:C.text}}>{lang==='ru'?l.subject_ru:l.subject_kz}</Text>
                  <Text style={{fontSize:12,color:C.textSub,marginTop:1}}>{l.teacher} · {lang==='ru'?'Ауд.':'Аудит.'} {l.cab}</Text>
                </View>
              </View>
            </Card>
          ))}

          {/* Мини-статистика */}
          <SecTitle style={{marginTop:6}}>{lang==='ru'?'Моя посещаемость':'Менің қатысуым'}</SecTitle>
          <View style={{flexDirection:'row',gap:8,marginBottom:10}}>
            <StatBox value={`${pct}%`} label={lang==='ru'?'Явка':'Келу'} color={pct>=75?C.success:C.danger} icon="📊"/>
            <StatBox value={presentCount} label={lang==='ru'?'Присутствовал':'Болды'} color={C.success} icon="✅"/>
            <StatBox value={totalCount-presentCount} label={lang==='ru'?'Пропустил':'Өткізді'} color={C.danger} icon="❌"/>
          </View>
          <Card>
            <Text style={{fontSize:12,color:C.textSub,marginBottom:6}}>{lang==='ru'?'Процент посещаемости':'Қатысу пайызы'}: {pct}%</Text>
            <ProgBar value={pct} max={100} color={pct>=75?C.success:pct>=50?C.warning:C.danger}/>
          </Card>
          <View style={{height:20}}/>
        </ScrollView>
      )}

      {/* SCHEDULE */}
      {nav==='schedule' && (
        <View style={{flex:1}}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{backgroundColor:C.surface,maxHeight:52,borderBottomWidth:0.5,borderBottomColor:C.border}}>
            <View style={{flexDirection:'row',paddingHorizontal:10,paddingVertical:8,gap:6}}>
              {DAYS.map((d,i)=>(
                <TouchableOpacity key={i} onPress={()=>setDayIdx(i)}
                  style={{paddingHorizontal:14,paddingVertical:6,borderRadius:R.full,backgroundColor:dayIdx===i?C.primary:C.surface2,borderWidth:0.5,borderColor:dayIdx===i?C.primary:C.border}}>
                  <Text style={{fontSize:12,fontWeight:'700',color:dayIdx===i?'#fff':C.textSub}}>{d}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
          <ScrollView style={s.scroll} showsVerticalScrollIndicator={false}>
            {todayLessons.filter(l=>l.subject_ru).length===0
              ? <Empty icon="📭" text={lang==='ru'?'В этот день нет занятий':'Бұл күні сабақ жоқ'}/>
              : todayLessons.filter(l=>l.subject_ru).map((l,i)=>(
                  <Card key={i}>
                    <View style={{flexDirection:'row',alignItems:'flex-start',gap:12}}>
                      <View style={{width:52,backgroundColor:C.primaryLight,borderRadius:R.md,padding:6,alignItems:'center'}}>
                        <Text style={{fontSize:11,fontWeight:'800',color:C.primary}}>{l.time.split('-')[0]}</Text>
                        <Text style={{fontSize:10,color:C.primary,marginTop:1}}>{l.time.split('-')[1]}</Text>
                      </View>
                      <View style={{flex:1}}>
                        <Text style={{fontSize:14,fontWeight:'700',color:C.text}}>{lang==='ru'?l.subject_ru:l.subject_kz}</Text>
                        <Text style={{fontSize:12,color:C.textSub,marginTop:2}}>👨‍🏫 {l.teacher}</Text>
                        <Text style={{fontSize:12,color:C.textSub}}>🏫 {lang==='ru'?'Ауд.':'Аудит.'} {l.cab}</Text>
                        {l.code?<Text style={{fontSize:11,color:C.textLight,marginTop:2}}>{l.code}</Text>:null}
                      </View>
                    </View>
                  </Card>
                ))
            }
            <View style={{height:20}}/>
          </ScrollView>
        </View>
      )}

      {/* ATTENDANCE */}
      {nav==='attendance' && (
        <ScrollView style={s.scroll} showsVerticalScrollIndicator={false}>
          <SecTitle>{lang==='ru'?'История посещаемости':'Қатысу тарихы'}</SecTitle>
          {myAttendance.length===0
            ? <Empty icon="📋" text={lang==='ru'?'История пуста':'Тарих бос'}/>
            : myAttendance.map((a,i)=>(
                <Card key={i}>
                  <View style={{flexDirection:'row',alignItems:'center',gap:12}}>
                    <View style={{backgroundColor:C.primaryLight,paddingHorizontal:10,paddingVertical:6,borderRadius:R.md}}>
                      <Text style={{fontSize:12,fontWeight:'700',color:C.primary}}>{a.date}</Text>
                    </View>
                    <Text style={{flex:1,fontSize:14,color:C.text,fontWeight:'500'}}>ПО-112</Text>
                    <Badge label={{present:lang==='ru'?'Присутствовал':'Болды',absent:lang==='ru'?'Отсутствовал':'Жоқ болды',late:lang==='ru'?'Опоздал':'Кешікті',excused:lang==='ru'?'Уважит.':'Дәлелді'}[a.status]||a.status} type={a.status}/>
                  </View>
                </Card>
              ))
          }
          <View style={{height:20}}/>
        </ScrollView>
      )}

      {/* NOTIFICATIONS */}
      {nav==='notifs' && (
        <ScrollView style={s.scroll} showsVerticalScrollIndicator={false}>
          {unread>0&&(
            <TouchableOpacity onPress={async()=>{await API.readAllNotifs();setNotifications(prev=>prev.map(n=>({...n,read:true})));}}
              style={{backgroundColor:C.primaryLight,borderRadius:R.md,padding:12,marginBottom:10,alignItems:'center'}}>
              <Text style={{color:C.primary,fontWeight:'700',fontSize:13}}>✓ {lang==='ru'?'Отметить все прочитанными':'Барлығын оқылды деп белгілеу'}</Text>
            </TouchableOpacity>
          )}
          {notifications.length===0
            ? <Empty icon="🔔" text={lang==='ru'?'Уведомлений нет':'Хабарламалар жоқ'}/>
            : notifications.map(n=>(
                <TouchableOpacity key={n.id} onPress={()=>readNotif(n.id)}>
                  <Card accent={!n.read?{absent:C.danger,late:C.warning,ai:C.purple,present:C.success,replacement:C.warning}[n.type]||C.primary:undefined}>
                    <View style={{flexDirection:'row',gap:10}}>
                      <Text style={{fontSize:22}}>{{absent:'❌',late:'⏰',ai:'🤖',present:'✅',replacement:'🔄',info:'ℹ️'}[n.type]||'🔔'}</Text>
                      <View style={{flex:1}}>
                        <Text style={{fontSize:14,color:C.text,lineHeight:20,fontWeight:n.read?'400':'600'}}>{lang==='ru'?n.text_ru:n.text_kz}</Text>
                        <Text style={{fontSize:11,color:C.textSub,marginTop:4}}>{n.time}</Text>
                      </View>
                      {!n.read&&<View style={{width:8,height:8,borderRadius:4,backgroundColor:C.primary,marginTop:6}}/>}
                    </View>
                  </Card>
                </TouchableOpacity>
              ))
          }
          <View style={{height:20}}/>
        </ScrollView>
      )}

      {/* PROFILE */}
      {nav==='profile' && (
        <ScrollView style={s.scroll} showsVerticalScrollIndicator={false}>
          <Card style={{alignItems:'center',paddingVertical:24}}>
            <Avatar initials={user.name.split(' ').map(w=>w[0]).join('').slice(0,2)} type="blue" size={72}/>
            <Text style={{fontSize:20,fontWeight:'800',color:C.text,marginTop:12,textAlign:'center'}}>{user.name}</Text>
            <Text style={{fontSize:14,color:C.textSub,marginTop:4}}>Студент · ПО-112</Text>
            <Text style={{fontSize:12,color:C.textSub}}>ЕАТК · Web-Дизайнер</Text>
          </Card>
          <Card>
            {[
              {icon:'📞',label:lang==='ru'?'Телефон':'Телефон',val:user.phone||'—'},
              {icon:'🏫',label:lang==='ru'?'Группа':'Топ',val:'ПО-112'},
              {icon:'📚',label:lang==='ru'?'Специальность':'Мамандық',val:'Web-Дизайнер'},
              {icon:'🎓',label:lang==='ru'?'Курс':'Курс',val:'1 курс / 2025-2026'},
            ].map((r,i)=>(
              <View key={i}>
                {i>0&&<Divider/>}
                <View style={{flexDirection:'row',alignItems:'center',gap:12,paddingVertical:4}}>
                  <Text style={{fontSize:20}}>{r.icon}</Text>
                  <View style={{flex:1}}>
                    <Text style={{fontSize:11,color:C.textSub,fontWeight:'600'}}>{r.label}</Text>
                    <Text style={{fontSize:14,color:C.text,fontWeight:'500',marginTop:1}}>{r.val}</Text>
                  </View>
                </View>
              </View>
            ))}
          </Card>
          <Card>
            <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
              <Text style={{fontSize:14,color:C.text,fontWeight:'500'}}>{lang==='ru'?'Язык интерфейса':'Интерфейс тілі'}</Text>
              <LangSwitch lang={lang} setLang={setLang}/>
            </View>
          </Card>
          <TouchableOpacity onPress={onLogout} style={{backgroundColor:C.dangerBg,borderRadius:R.lg,padding:14,alignItems:'center',borderWidth:0.5,borderColor:C.dangerBorder,marginTop:4}}>
            <Text style={{fontSize:14,fontWeight:'700',color:C.danger}}>🚪 {lang==='ru'?'Выйти из аккаунта':'Шығу'}</Text>
          </TouchableOpacity>
          <View style={{height:20}}/>
        </ScrollView>
      )}

      <BottomNav items={navItems} active={nav} onSelect={setNav} unread={unread}/>

      {/* QR Modal */}
      <Modal visible={qrModal} transparent animationType="fade" onRequestClose={()=>setQrModal(false)}>
        <TouchableOpacity style={{flex:1,backgroundColor:'rgba(0,0,0,0.6)',alignItems:'center',justifyContent:'center'}} activeOpacity={1} onPress={()=>setQrModal(false)}>
          <View style={{backgroundColor:C.surface,borderRadius:R.xl,padding:28,width:'82%',alignItems:'center'}}>
            <Text style={{fontSize:18,fontWeight:'800',color:C.text,marginBottom:4}}>{lang==='ru'?'Мой QR-код':'Менің QR-кодым'}</Text>
            <Text style={{fontSize:12,color:C.textSub,marginBottom:20,textAlign:'center'}}>{user.name}</Text>
            <View style={{width:180,height:180,backgroundColor:C.bg,borderRadius:R.lg,alignItems:'center',justifyContent:'center',borderWidth:2,borderColor:C.border,marginBottom:16}}>
              <Text style={{fontSize:90}}>⬛</Text>
            </View>
            <Text style={{fontSize:12,color:C.textSub,marginBottom:20}}>ID: {user.id} · ПО-112</Text>
            <TouchableOpacity onPress={()=>setQrModal(false)} style={{backgroundColor:C.primary,borderRadius:R.md,paddingHorizontal:30,paddingVertical:12}}>
              <Text style={{color:'#fff',fontWeight:'700'}}>{lang==='ru'?'Закрыть':'Жабу'}</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe:{flex:1,backgroundColor:C.bg},
  topBar:{backgroundColor:C.surface,paddingHorizontal:16,paddingVertical:12,borderBottomWidth:0.5,borderBottomColor:C.border,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  topTitle:{fontSize:17,fontWeight:'800',color:C.text},
  topSub:{fontSize:12,color:C.textSub,marginTop:1},
  scroll:{flex:1,paddingHorizontal:14,paddingTop:12},
  qrBox:{width:90,height:90,backgroundColor:C.bg,borderRadius:R.lg,alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:C.border},
});
