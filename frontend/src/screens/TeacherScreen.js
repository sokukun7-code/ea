// src/screens/TeacherScreen.js
import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, SafeAreaView, StatusBar, StyleSheet, Modal, Alert, RefreshControl } from 'react-native';
import { API } from '../api';
import { C, R } from '../theme';
import { Card, Avatar, Badge, SecTitle, BottomNav, ProgBar, Divider, LangSwitch, Loader, Empty } from '../components';

const DAYS_RU = ['Понедельник','Вторник','Среда','Четверг','Пятница'];
const DAYS_KZ = ['Дүйсенбі','Сейсенбі','Сәрсенбі','Бейсенбі','Жұма'];
const DAYS_KEY = ['Дүйсенбі/Понедельник','Сейсенбі/Вторник','Сәрсенбі/Среда','Бейсенбі/Четверг','Жұма/Пятница'];

const REASONS = {
  ru:[{k:'illness',icon:'🤒',lbl:'Болезнь'},{k:'meeting',icon:'📋',lbl:'Совещание'},{k:'emergency',icon:'🚨',lbl:'Экстренная ситуация'},{k:'other',icon:'📝',lbl:'Другое'}],
  kz:[{k:'illness',icon:'🤒',lbl:'Ауру'},{k:'meeting',icon:'📋',lbl:'Кеңес'},{k:'emergency',icon:'🚨',lbl:'Төтенше жағдай'},{k:'other',icon:'📝',lbl:'Басқа'}],
};

export default function TeacherScreen({ user, lang, setLang, onLogout }) {
  const [nav, setNav] = useState('home');
  const [schedule, setSchedule] = useState({});
  const [teachers, setTeachers] = useState([]);
  const [replacements, setReplacements] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [dayIdx, setDayIdx] = useState(Math.min(Math.max(new Date().getDay()-1,0),4));
  const [cancelModal, setCancelModal] = useState(null);
  const [reason, setReason] = useState(null);
  const [aiStep, setAiStep] = useState(0); // 0=reason, 1=searching, 2=results
  const [aiResults, setAiResults] = useState([]);
  const [confirmedId, setConfirmedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const DAYS = lang==='ru'?DAYS_RU:DAYS_KZ;
  const unread = notifications.filter(n=>!n.read).length;

  const load = useCallback(async () => {
    try {
      const [sched, tchs, repls, notifs] = await Promise.all([
        API.getSchedule(), API.getTeachers(), API.getReplacements(), API.getNotifications()
      ]);
      setSchedule(sched);
      setTeachers(tchs);
      setReplacements(repls);
      setNotifications(notifs);
    } catch(e) { Alert.alert('Ошибка', e.message); }
    finally { setLoading(false); setRefreshing(false); }
  }, []);

  useEffect(()=>{load();}, []);

  const handleCancel = (lesson, day) => {
    setCancelModal({...lesson, dayLabel: day});
    setAiStep(0); setReason(null); setAiResults([]); setConfirmedId(null);
  };

  const handleReasonSelect = async (r) => {
    setReason(r);
    setAiStep(1);
    try {
      const dayLessons = schedule[cancelModal.dayLabel]||[];
      const lesson = dayLessons.find(l=>l.time===cancelModal.time);
      const res = await API.requestReplacement({
        day: cancelModal.dayLabel,
        lesson_time: cancelModal.time,
        subject: lang==='ru'?cancelModal.subject_ru:cancelModal.subject_kz,
        reason: r,
        replacement_teacher_name: '',
      });
      setAiResults(res.candidates||[]);
      setAiStep(2);
    } catch(e) {
      Alert.alert('Ошибка', e.message);
      setAiStep(0);
    }
  };

  const handleConfirm = async (candidate, replId) => {
    try {
      await API.confirmReplacement(replId, candidate.name);
      setConfirmedId(candidate.id);
      Alert.alert('✅', lang==='ru'
        ?`Замена подтверждена!\n${candidate.name} проведёт занятие.\nВсем студентам группы ПО-112 отправлено уведомление!`
        :`Алмастыру расталды!\n${candidate.name} сабақ өткізеді.\nПО-112 тобының барлық студенттеріне хабарлама жіберілді!`);
      setTimeout(()=>setCancelModal(null), 500);
      load();
    } catch(e) { Alert.alert('Ошибка', e.message); }
  };

  const todayLessons = (schedule[DAYS_KEY[dayIdx]]||[]).filter(l=>l.subject_ru);
  const myLessons = todayLessons.filter(l => l.teacher && (
    l.teacher.includes('Бегазимов') || l.teacher.includes('Ибраева') ||
    l.teacher.includes('Мүксиева') || l.teacher.includes('Кожамбекова') ||
    l.teacher.includes('Дармеш') || l.teacher.includes(user.name.split(' ')[0])
  ));

  const navItems = [
    {key:'home', icon:'🏠', label:lang==='ru'?'Главная':'Басты'},
    {key:'schedule', icon:'📅', label:lang==='ru'?'Расписание':'Кесте'},
    {key:'replacements', icon:'🔄', label:lang==='ru'?'Замены':'Алмастыру'},
    {key:'notifs', icon:'🔔', label:lang==='ru'?'Уведомления':'Хабарлама'},
    {key:'profile', icon:'👤', label:lang==='ru'?'Профиль':'Профиль'},
  ];

  if (loading) return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}><Loader/></SafeAreaView>;

  return (
    <SafeAreaView style={s.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={C.surface}/>
      <View style={s.topBar}>
        <View>
          <Text style={s.topTitle}>{user.name}</Text>
          <Text style={s.topSub}>{lang==='ru'?'Учитель':'Мұғалім'} · ЕАТК</Text>
        </View>
        <LangSwitch lang={lang} setLang={setLang}/>
      </View>

      {nav==='home' && (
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
          <ScrollView style={s.scroll} showsVerticalScrollIndicator={false}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={()=>{setRefreshing(true);load();}} colors={[C.primary]}/>}>
            <SecTitle>{lang==='ru'?'Занятия группы ПО-112':'ПО-112 тобының сабақтары'}</SecTitle>
            {todayLessons.length===0
              ? <Empty icon="📭" text={lang==='ru'?'В этот день нет занятий':'Бұл күні сабақ жоқ'}/>
              : todayLessons.map((l,i)=>(
                  <Card key={i}>
                    <View style={{flexDirection:'row',alignItems:'center',gap:12}}>
                      <View style={{width:52,backgroundColor:C.primaryLight,borderRadius:R.md,padding:7,alignItems:'center'}}>
                        <Text style={{fontSize:11,fontWeight:'800',color:C.primary}}>{l.time.split('-')[0]}</Text>
                        <Text style={{fontSize:9,color:C.primary}}>{l.time.split('-')[1]}</Text>
                      </View>
                      <View style={{flex:1}}>
                        <Text style={{fontSize:14,fontWeight:'700',color:C.text}}>{lang==='ru'?l.subject_ru:l.subject_kz}</Text>
                        <Text style={{fontSize:12,color:C.textSub,marginTop:1}}>👨‍🏫 {l.teacher||'—'}</Text>
                        <Text style={{fontSize:12,color:C.textSub}}>🏫 {l.cab}</Text>
                      </View>
                      <TouchableOpacity onPress={()=>handleCancel(l, DAYS_KEY[dayIdx])}
                        style={{backgroundColor:C.dangerBg,paddingHorizontal:10,paddingVertical:6,borderRadius:R.md,borderWidth:0.5,borderColor:C.dangerBorder}}>
                        <Text style={{fontSize:12,color:C.danger,fontWeight:'700'}}>{lang==='ru'?'Отменить':'Болдырмау'}</Text>
                      </TouchableOpacity>
                    </View>
                  </Card>
                ))
            }
            <View style={{height:20}}/>
          </ScrollView>
        </View>
      )}

      {nav==='schedule' && (
        <ScrollView style={s.scroll} showsVerticalScrollIndicator={false}>
          {Object.entries(schedule).map(([day,lessons])=>(
            <View key={day}>
              <SecTitle>{lang==='ru'?day.split('/')[1]:day.split('/')[0]}</SecTitle>
              {lessons.filter(l=>l.subject_ru).map((l,i)=>(
                <Card key={i}>
                  <View style={{flexDirection:'row',gap:10,alignItems:'center'}}>
                    <View style={{width:52,backgroundColor:C.primaryLight,borderRadius:R.md,padding:6,alignItems:'center'}}>
                      <Text style={{fontSize:11,fontWeight:'800',color:C.primary}}>{l.time.split('-')[0]}</Text>
                    </View>
                    <View style={{flex:1}}>
                      <Text style={{fontSize:13,fontWeight:'700',color:C.text}}>{lang==='ru'?l.subject_ru:l.subject_kz}</Text>
                      <Text style={{fontSize:11,color:C.textSub}}>👨‍🏫 {l.teacher} · 🏫 {l.cab}</Text>
                    </View>
                  </View>
                </Card>
              ))}
            </View>
          ))}
          <View style={{height:20}}/>
        </ScrollView>
      )}

      {nav==='replacements' && (
        <ScrollView style={s.scroll} showsVerticalScrollIndicator={false}>
          {replacements.length===0
            ? <Empty icon="🔄" text={lang==='ru'?'Замен нет':'Алмастырулар жоқ'}/>
            : replacements.map(r=>(
                <Card key={r.id} accent={r.status==='confirmed'?C.success:C.warning}>
                  <Text style={{fontSize:15,fontWeight:'700',color:C.text}}>{r.subject}</Text>
                  <Text style={{fontSize:12,color:C.textSub,marginTop:2}}>{r.day.split('/')[lang==='ru'?1:0]} · {r.time}</Text>
                  <Text style={{fontSize:12,color:C.textSub}}>{lang==='ru'?'Причина:':'Себеп:'} {r.reason}</Text>
                  {r.replacement_teacher&&<Text style={{fontSize:13,color:C.success,fontWeight:'600',marginTop:4}}>✓ {r.replacement_teacher}</Text>}
                  <Badge label={r.status==='confirmed'?(lang==='ru'?'Подтверждено':'Расталды'):(lang==='ru'?'Ожидает':'Күтеді')} type={r.status==='confirmed'?'present':'replaced'} style={{marginTop:6,alignSelf:'flex-start'}}/>
                </Card>
              ))
          }
          <View style={{height:20}}/>
        </ScrollView>
      )}

      {nav==='notifs' && (
        <ScrollView style={s.scroll} showsVerticalScrollIndicator={false}>
          {notifications.map(n=>(
            <Card key={n.id} accent={!n.read?C.primary:undefined}>
              <View style={{flexDirection:'row',gap:10}}>
                <Text style={{fontSize:20}}>{{absent:'❌',late:'⏰',ai:'🤖',present:'✅',replacement:'🔄'}[n.type]||'🔔'}</Text>
                <View style={{flex:1}}>
                  <Text style={{fontSize:14,color:C.text,fontWeight:n.read?'400':'700'}}>{lang==='ru'?n.text_ru:n.text_kz}</Text>
                  <Text style={{fontSize:11,color:C.textSub,marginTop:3}}>{n.time}</Text>
                </View>
              </View>
            </Card>
          ))}
          {notifications.length===0&&<Empty icon="🔔" text={lang==='ru'?'Уведомлений нет':'Хабарламалар жоқ'}/>}
          <View style={{height:20}}/>
        </ScrollView>
      )}

      {nav==='profile' && (
        <ScrollView style={s.scroll} showsVerticalScrollIndicator={false}>
          <Card style={{alignItems:'center',paddingVertical:24}}>
            <Avatar initials={user.name.split(' ').map(w=>w[0]).join('').slice(0,2)} type="gold" size={72}/>
            <Text style={{fontSize:20,fontWeight:'800',color:C.text,marginTop:12,textAlign:'center'}}>{user.name}</Text>
            <Text style={{fontSize:14,color:C.textSub,marginTop:4}}>{lang==='ru'?'Учитель':'Мұғалім'} · ЕАТК</Text>
            <Text style={{fontSize:13,color:C.primary,marginTop:2,fontWeight:'600'}}>{user.subject}</Text>
          </Card>
          <Card>
            {[
              {icon:'📞',label:lang==='ru'?'Телефон':'Телефон',val:user.phone||'—'},
              {icon:'📚',label:lang==='ru'?'Предметы':'Пәндер',val:user.subject},
            ].map((r,i)=>(
              <View key={i}>{i>0&&<Divider/>}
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
              <Text style={{fontSize:14,color:C.text,fontWeight:'500'}}>{lang==='ru'?'Язык':'Тіл'}</Text>
              <LangSwitch lang={lang} setLang={setLang}/>
            </View>
          </Card>
          <TouchableOpacity onPress={onLogout} style={{backgroundColor:C.dangerBg,borderRadius:R.lg,padding:14,alignItems:'center',borderWidth:0.5,borderColor:C.dangerBorder,marginTop:4}}>
            <Text style={{fontSize:14,fontWeight:'700',color:C.danger}}>🚪 {lang==='ru'?'Выйти':'Шығу'}</Text>
          </TouchableOpacity>
          <View style={{height:20}}/>
        </ScrollView>
      )}

      <BottomNav items={navItems} active={nav} onSelect={setNav} unread={unread}/>

      {/* AI Cancel Modal */}
      <Modal visible={!!cancelModal} transparent animationType="slide" onRequestClose={()=>setCancelModal(null)}>
        <View style={{flex:1,backgroundColor:'rgba(0,0,0,0.45)',justifyContent:'flex-end'}}>
          <View style={{backgroundColor:C.surface,borderTopLeftRadius:24,borderTopRightRadius:24,padding:20,paddingBottom:36}}>
            {cancelModal && aiStep===0 && (<>
              <Text style={{fontSize:18,fontWeight:'800',color:C.text,marginBottom:4}}>
                {lang==='ru'?'Отменить занятие':'Сабақты болдырмау'}
              </Text>
              <Text style={{fontSize:13,color:C.textSub,marginBottom:14}}>
                {lang==='ru'?cancelModal.subject_ru:cancelModal.subject_kz} · {cancelModal.time}
              </Text>
              <Divider/>
              <Text style={{fontSize:13,color:C.textSub,marginBottom:10}}>{lang==='ru'?'Причина:':'Себеп:'}</Text>
              {REASONS[lang].map(r=>(
                <TouchableOpacity key={r.k} onPress={()=>handleReasonSelect(r.k)}
                  style={{flexDirection:'row',alignItems:'center',gap:12,padding:14,borderRadius:R.lg,borderWidth:1,borderColor:C.border,backgroundColor:C.bg,marginBottom:8}}>
                  <Text style={{fontSize:22}}>{r.icon}</Text>
                  <Text style={{flex:1,fontSize:15,fontWeight:'600',color:C.text}}>{r.lbl}</Text>
                </TouchableOpacity>
              ))}
              <TouchableOpacity onPress={()=>setCancelModal(null)} style={{paddingVertical:12,alignItems:'center',borderTopWidth:0.5,borderTopColor:C.border,marginTop:4}}>
                <Text style={{fontSize:14,color:C.textSub}}>{lang==='ru'?'Назад':'Артқа'}</Text>
              </TouchableOpacity>
            </>)}

            {aiStep===1 && (
              <View style={{alignItems:'center',paddingVertical:30}}>
                <View style={{width:72,height:72,borderRadius:36,backgroundColor:C.purpleBg,alignItems:'center',justifyContent:'center',marginBottom:16}}>
                  <Text style={{fontSize:36}}>🤖</Text>
                </View>
                <Text style={{fontSize:17,fontWeight:'800',color:C.text}}>{lang==='ru'?'ИИ ищет замену...':'ЖИ алмастыру іздеуде...'}</Text>
                <Text style={{fontSize:13,color:C.textSub,marginTop:8,textAlign:'center'}}>
                  {lang==='ru'?'Анализируем расписание учителей ЕАТК':'ЕАТК мұғалімдерінің кестесін талдауда'}
                </Text>
              </View>
            )}

            {aiStep===2 && (<>
              <View style={{flexDirection:'row',alignItems:'center',gap:8,marginBottom:6}}>
                <View style={{width:10,height:10,borderRadius:5,backgroundColor:C.purple}}/>
                <Text style={{fontSize:18,fontWeight:'800',color:C.text}}>{lang==='ru'?'ИИ нашёл замену':'ЖИ алмастыру тапты'}</Text>
              </View>
              <Text style={{fontSize:13,color:C.textSub,marginBottom:14}}>
                {lang==='ru'?cancelModal.subject_ru:cancelModal.subject_kz} · {cancelModal.time}
              </Text>
              <Divider/>
              {aiResults.length===0
                ? <Text style={{color:C.danger,textAlign:'center',padding:20}}>{lang==='ru'?'Свободных учителей нет':'Бос мұғалімдер жоқ'}</Text>
                : aiResults.map(c=>(
                    <View key={c.id} style={{flexDirection:'row',alignItems:'center',gap:12,backgroundColor:C.bg,borderRadius:R.lg,padding:12,marginBottom:10}}>
                      <Avatar initials={c.name.split(' ').map(w=>w[0]).join('').slice(0,2)} type="blue"/>
                      <View style={{flex:1}}>
                        <Text style={{fontSize:14,fontWeight:'700',color:C.text}}>{c.name}</Text>
                        <Text style={{fontSize:12,color:C.textSub}}>{c.subject}</Text>
                        <View style={{flexDirection:'row',alignItems:'center',gap:8,marginTop:4}}>
                          <ProgBar value={c.match} max={100} color={c.match>=90?C.success:C.warning}/>
                          <Text style={{fontSize:11,fontWeight:'700',color:c.match>=90?C.success:C.warning,width:36}}>{c.match}%</Text>
                        </View>
                      </View>
                      {confirmedId===c.id
                        ? <Badge label="✓" type="present"/>
                        : <TouchableOpacity onPress={()=>{
                            const latestRepl = replacements[replacements.length-1];
                            handleConfirm(c, latestRepl?.id||'1');
                          }} style={{backgroundColor:C.primary,paddingHorizontal:14,paddingVertical:8,borderRadius:R.md}}>
                            <Text style={{color:'#fff',fontSize:13,fontWeight:'700'}}>{lang==='ru'?'Выбрать':'Таңдау'}</Text>
                          </TouchableOpacity>
                      }
                    </View>
                  ))
              }
              <TouchableOpacity onPress={()=>setCancelModal(null)} style={{paddingVertical:12,alignItems:'center',borderTopWidth:0.5,borderTopColor:C.border}}>
                <Text style={{fontSize:14,color:C.textSub}}>{lang==='ru'?'Закрыть':'Жабу'}</Text>
              </TouchableOpacity>
            </>)}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe:{flex:1,backgroundColor:C.bg},
  topBar:{backgroundColor:C.surface,paddingHorizontal:16,paddingVertical:12,borderBottomWidth:0.5,borderBottomColor:C.border,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  topTitle:{fontSize:16,fontWeight:'800',color:C.text},
  topSub:{fontSize:12,color:C.textSub,marginTop:1},
  scroll:{flex:1,paddingHorizontal:14,paddingTop:12},
});
