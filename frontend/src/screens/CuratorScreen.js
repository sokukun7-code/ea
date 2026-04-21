// src/screens/CuratorScreen.js
import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, SafeAreaView, StatusBar, StyleSheet, Modal, TextInput, RefreshControl, Alert } from 'react-native';
import { API } from '../api';
import { C, R } from '../theme';
import { Card, Avatar, Badge, SecTitle, StatBox, BottomNav, ProgBar, Divider, Btn, LangSwitch, Loader, Empty } from '../components';

const STATUS_OPT = {
  ru: [{k:'present',icon:'✅',lbl:'Присутствует',c:C.success},{k:'absent',icon:'❌',lbl:'Отсутствует',c:C.danger},{k:'late',icon:'⏰',lbl:'Опоздал',c:C.warning},{k:'excused',icon:'📋',lbl:'Уважит. причина',c:C.info}],
  kz: [{k:'present',icon:'✅',lbl:'Келді',c:C.success},{k:'absent',icon:'❌',lbl:'Жоқ',c:C.danger},{k:'late',icon:'⏰',lbl:'Кешікті',c:C.warning},{k:'excused',icon:'📋',lbl:'Дәлелді себеп',c:C.info}],
};

export default function CuratorScreen({ user, lang, setLang, onLogout }) {
  const [nav, setNav] = useState('home');
  const [todayData, setTodayData] = useState({present:0,absent:0,late:0,excused:0,total:0,students:[]});
  const [notifications, setNotifications] = useState([]);
  const [schedule, setSchedule] = useState({});
  const [search, setSearch] = useState('');
  const [filterSt, setFilterSt] = useState('all');
  const [markModal, setMarkModal] = useState(null);
  const [notifModal, setNotifModal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const unread = notifications.filter(n=>!n.read).length;

  const load = useCallback(async () => {
    try {
      const [att, notifs, sched] = await Promise.all([
        API.getTodayAttendance(), API.getNotifications(), API.getSchedule()
      ]);
      setTodayData(att);
      setNotifications(notifs);
      setSchedule(sched);
    } catch(e) { Alert.alert('Ошибка', e.message); }
    finally { setLoading(false); setRefreshing(false); }
  }, []);

  useEffect(() => { load(); const t = setInterval(load, 30000); return ()=>clearInterval(t); }, []);

  const markStudent = async (studentId, status) => {
    try {
      await API.markStudent(studentId, status);
      setMarkModal(null);
      Alert.alert('✓', lang==='ru'?'Статус обновлён. Уведомление отправлено!':'Мәртебе жаңартылды. Хабарлама жіберілді!');
      load();
    } catch(e) { Alert.alert('Ошибка', e.message); }
  };

  const readNotif = async (id) => {
    await API.readNotif(id);
    setNotifications(prev => prev.map(n => n.id===id?{...n,read:true}:n));
  };

  const filtered = todayData.students.filter(st => {
    const matchS = st.name.toLowerCase().includes(search.toLowerCase());
    const matchF = filterSt==='all'||st.status===filterSt;
    return matchS && matchF;
  });

  const navItems = [
    {key:'home', icon:'🏠', label:lang==='ru'?'Главная':'Басты'},
    {key:'students', icon:'👥', label:lang==='ru'?'Группа':'Топ'},
    {key:'notifs', icon:'🔔', label:lang==='ru'?'Уведомления':'Хабарлама'},
    {key:'schedule', icon:'📅', label:lang==='ru'?'Расписание':'Кесте'},
    {key:'profile', icon:'👤', label:lang==='ru'?'Профиль':'Профиль'},
  ];

  const avColor = {present:'present',absent:'absent',late:'late',excused:'blue'};
  const statusLabel = {
    ru:{present:'Присутствует',absent:'Отсутствует',late:'Опоздал',excused:'Уважит.'},
    kz:{present:'Келді',absent:'Жоқ',late:'Кешікті',excused:'Дәлелді'},
  };

  if (loading) return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}><Loader text={lang==='ru'?'Загрузка...':'Жүктелуде...'}/></SafeAreaView>;

  return (
    <SafeAreaView style={s.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={C.surface}/>
      <View style={s.topBar}>
        <View>
          <Text style={s.topTitle}>{lang==='ru'?'Куратор':'Куратор'} · ПО-112</Text>
          <Text style={s.topSub}>{user.name}</Text>
        </View>
        <View style={{flexDirection:'row',gap:8,alignItems:'center'}}>
          <LangSwitch lang={lang} setLang={setLang}/>
          {unread>0&&<View style={s.notifBadge}><Text style={s.notifBadgeTxt}>{unread}</Text></View>}
        </View>
      </View>

      {/* HOME */}
      {nav==='home' && (
        <ScrollView style={s.scroll} showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={()=>{setRefreshing(true);load();}} colors={[C.primary]}/>}>

          {/* Stats */}
          <View style={{flexDirection:'row',gap:8,marginBottom:10}}>
            <StatBox value={todayData.present} label={lang==='ru'?'Пришли':'Келді'} color={C.success} icon="✅"/>
            <StatBox value={todayData.absent} label={lang==='ru'?'Отсутствуют':'Жоқ'} color={C.danger} icon="❌"/>
            <StatBox value={todayData.late} label={lang==='ru'?'Опоздали':'Кешікті'} color={C.warning} icon="⏰"/>
          </View>

          <Card>
            <Text style={{fontSize:13,fontWeight:'600',color:C.textSub,marginBottom:6}}>
              {lang==='ru'?'Явка группы ПО-112':'ПО-112 тобының келуі'} — {todayData.total>0?Math.round((todayData.present/todayData.total)*100):0}%
            </Text>
            <ProgBar value={todayData.present} max={todayData.total} color={C.success}/>
            <Text style={{fontSize:12,color:C.textSub,marginTop:6}}>{todayData.present} / {todayData.total} {lang==='ru'?'студентов':'студент'}</Text>
          </Card>

          {/* Новые уведомления */}
          {notifications.filter(n=>!n.read).length>0&&(
            <>
              <SecTitle>{lang==='ru'?'Новые уведомления':'Жаңа хабарламалар'}</SecTitle>
              {notifications.filter(n=>!n.read).slice(0,3).map(n=>(
                <TouchableOpacity key={n.id} onPress={()=>readNotif(n.id)}>
                  <Card accent={{absent:C.danger,late:C.warning,ai:C.purple,present:C.success}[n.type]||C.primary}>
                    <View style={{flexDirection:'row',gap:10}}>
                      <Text style={{fontSize:20}}>{{absent:'❌',late:'⏰',ai:'🤖',present:'✅'}[n.type]||'🔔'}</Text>
                      <View style={{flex:1}}>
                        <Text style={{fontSize:14,fontWeight:'600',color:C.text}}>{lang==='ru'?n.text_ru:n.text_kz}</Text>
                        <Text style={{fontSize:11,color:C.textSub,marginTop:3}}>{n.time}</Text>
                      </View>
                    </View>
                  </Card>
                </TouchableOpacity>
              ))}
            </>
          )}

          {/* Отсутствующие */}
          <SecTitle right={<Text style={{fontSize:11,color:C.textSub}}>{lang==='ru'?'Нажми для отметки':'Белгілеу үшін басыңыз'}</Text>}>
            {lang==='ru'?'Требуют внимания':'Назар аударуды қажет етеді'}
          </SecTitle>
          {todayData.students.filter(s=>s.status!=='present').map(st=>(
            <Card key={st.id} onPress={()=>setMarkModal(st)}>
              <View style={{flexDirection:'row',alignItems:'center',gap:12}}>
                <Avatar initials={st.name.split(' ').map(w=>w[0]).join('').slice(0,2)} type={avColor[st.status]||'blue'}/>
                <View style={{flex:1}}>
                  <Text style={{fontSize:14,fontWeight:'700',color:C.text}}>{st.name}</Text>
                  <Text style={{fontSize:11,color:C.textSub}}>{st.phone}</Text>
                </View>
                <View style={{gap:6,alignItems:'flex-end'}}>
                  <Badge label={statusLabel[lang][st.status]||st.status} type={st.status}/>
                  <TouchableOpacity onPress={()=>setNotifModal(st)} style={{backgroundColor:C.primaryLight,paddingHorizontal:10,paddingVertical:4,borderRadius:R.full}}>
                    <Text style={{fontSize:11,color:C.primary,fontWeight:'700'}}>📲 {lang==='ru'?'Уведомить':'Хабарлау'}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </Card>
          ))}
          <View style={{height:20}}/>
        </ScrollView>
      )}

      {/* STUDENTS */}
      {nav==='students' && (
        <View style={{flex:1}}>
          <View style={{backgroundColor:C.surface,paddingHorizontal:14,paddingVertical:10,flexDirection:'row',gap:10,borderBottomWidth:0.5,borderBottomColor:C.border}}>
            <View style={{flex:1,flexDirection:'row',alignItems:'center',backgroundColor:C.bg,borderRadius:R.md,paddingHorizontal:12,paddingVertical:9,borderWidth:0.5,borderColor:C.border}}>
              <Text style={{fontSize:14,marginRight:6}}>🔍</Text>
              <TextInput style={{flex:1,fontSize:14,color:C.text}} value={search} onChangeText={setSearch}
                placeholder={lang==='ru'?'Поиск студента...':'Студент іздеу...'} placeholderTextColor={C.textLight}/>
            </View>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{backgroundColor:C.surface,maxHeight:46,borderBottomWidth:0.5,borderBottomColor:C.border}}>
            <View style={{flexDirection:'row',paddingHorizontal:12,paddingVertical:8,gap:6}}>
              {['all','present','absent','late'].map(f=>(
                <TouchableOpacity key={f} onPress={()=>setFilterSt(f)}
                  style={{paddingHorizontal:12,paddingVertical:5,borderRadius:R.full,backgroundColor:filterSt===f?C.primary:C.surface2,borderWidth:0.5,borderColor:filterSt===f?C.primary:C.border}}>
                  <Text style={{fontSize:12,fontWeight:'700',color:filterSt===f?'#fff':C.textSub}}>
                    {{all:lang==='ru'?'Все':'Барлығы',present:lang==='ru'?'Пришли':'Келді',absent:lang==='ru'?'Отсутствуют':'Жоқ',late:lang==='ru'?'Опоздали':'Кешікті'}[f]}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
          <ScrollView style={s.scroll} showsVerticalScrollIndicator={false}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={()=>{setRefreshing(true);load();}} colors={[C.primary]}/>}>
            {filtered.map(st=>(
              <Card key={st.id} onPress={()=>setMarkModal(st)}>
                <View style={{flexDirection:'row',alignItems:'center',gap:12}}>
                  <Avatar initials={st.name.split(' ').map(w=>w[0]).join('').slice(0,2)} type={avColor[st.status]||'blue'}/>
                  <Text style={{flex:1,fontSize:14,fontWeight:'600',color:C.text}}>{st.name}</Text>
                  <Badge label={statusLabel[lang][st.status]||st.status} type={st.status}/>
                </View>
              </Card>
            ))}
            <View style={{height:20}}/>
          </ScrollView>
        </View>
      )}

      {/* NOTIFS */}
      {nav==='notifs' && (
        <ScrollView style={s.scroll} showsVerticalScrollIndicator={false}>
          {unread>0&&(
            <TouchableOpacity onPress={async()=>{await API.readAllNotifs();setNotifications(prev=>prev.map(n=>({...n,read:true})));}}
              style={{backgroundColor:C.primaryLight,borderRadius:R.md,padding:12,marginBottom:10,alignItems:'center'}}>
              <Text style={{color:C.primary,fontWeight:'700',fontSize:13}}>✓ {lang==='ru'?'Все прочитаны':'Барлығы оқылды'}</Text>
            </TouchableOpacity>
          )}
          {notifications.length===0
            ? <Empty icon="🔔" text={lang==='ru'?'Уведомлений нет':'Хабарламалар жоқ'}/>
            : notifications.map(n=>(
                <TouchableOpacity key={n.id} onPress={()=>readNotif(n.id)}>
                  <Card accent={!n.read?{absent:C.danger,late:C.warning,ai:C.purple,present:C.success,replacement:C.warning}[n.type]||C.primary:undefined}>
                    <View style={{flexDirection:'row',gap:10}}>
                      <Text style={{fontSize:22}}>{{absent:'❌',late:'⏰',ai:'🤖',present:'✅',replacement:'🔄'}[n.type]||'🔔'}</Text>
                      <View style={{flex:1}}>
                        <Text style={{fontSize:14,color:C.text,lineHeight:20,fontWeight:n.read?'400':'700'}}>{lang==='ru'?n.text_ru:n.text_kz}</Text>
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

      {/* SCHEDULE */}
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

      {/* PROFILE */}
      {nav==='profile' && (
        <ScrollView style={s.scroll} showsVerticalScrollIndicator={false}>
          <Card style={{alignItems:'center',paddingVertical:24}}>
            <Avatar initials="КБ" type="green" size={72}/>
            <Text style={{fontSize:20,fontWeight:'800',color:C.text,marginTop:12,textAlign:'center'}}>{user.name}</Text>
            <Text style={{fontSize:14,color:C.textSub,marginTop:4}}>{lang==='ru'?'Куратор':'Куратор'} · ПО-112</Text>
          </Card>
          <Card>
            {[
              {icon:'📞',label:lang==='ru'?'Телефон':'Телефон',val:'+77078780466'},
              {icon:'👥',label:lang==='ru'?'Группа':'Топ',val:'ПО-112 (23 студента)'},
              {icon:'🏫',label:lang==='ru'?'Колледж':'Колледж',val:'ЕАТК'},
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

      {/* Mark Modal */}
      <Modal visible={!!markModal} transparent animationType="slide" onRequestClose={()=>setMarkModal(null)}>
        <View style={s.modalOverlay}>
          <View style={s.modalBox}>
            {markModal&&<>
              <View style={{alignItems:'center',marginBottom:16}}>
                <Avatar initials={markModal.name.split(' ').map(w=>w[0]).join('').slice(0,2)} type={avColor[markModal.status]||'blue'} size={56}/>
                <Text style={{fontSize:17,fontWeight:'800',marginTop:10,color:C.text,textAlign:'center'}}>{markModal.name}</Text>
                <Text style={{fontSize:12,color:C.textSub}}>ПО-112</Text>
              </View>
              <Divider/>
              <Text style={{fontSize:13,color:C.textSub,marginBottom:12,textAlign:'center'}}>{lang==='ru'?'Изменить статус:':'Мәртебені өзгерту:'}</Text>
              {STATUS_OPT[lang].map(opt=>(
                <TouchableOpacity key={opt.k} onPress={()=>markStudent(markModal.id,opt.k)}
                  style={{flexDirection:'row',alignItems:'center',gap:12,padding:14,borderRadius:R.lg,borderWidth:1,borderColor:opt.c+'40',backgroundColor:opt.c+'10',marginBottom:8}}>
                  <Text style={{fontSize:22}}>{opt.icon}</Text>
                  <Text style={{flex:1,fontSize:15,fontWeight:'700',color:opt.c}}>{opt.lbl}</Text>
                  {markModal.status===opt.k&&<Text style={{fontSize:18,color:opt.c}}>✓</Text>}
                </TouchableOpacity>
              ))}
              <TouchableOpacity onPress={()=>setMarkModal(null)} style={{paddingVertical:12,alignItems:'center',borderTopWidth:0.5,borderTopColor:C.border,marginTop:4}}>
                <Text style={{fontSize:14,color:C.textSub}}>{lang==='ru'?'Отмена':'Болдырмау'}</Text>
              </TouchableOpacity>
            </>}
          </View>
        </View>
      </Modal>

      {/* Notif Modal */}
      <Modal visible={!!notifModal} transparent animationType="slide" onRequestClose={()=>setNotifModal(null)}>
        <View style={s.modalOverlay}>
          <View style={s.modalBox}>
            {notifModal&&<>
              <Text style={{fontSize:17,fontWeight:'800',color:C.text,marginBottom:4}}>📲 {lang==='ru'?'Уведомление родителям':'Ата-анаға хабарлама'}</Text>
              <Text style={{fontSize:13,color:C.textSub,marginBottom:14}}>{notifModal.name}</Text>
              <View style={{backgroundColor:C.bg,borderRadius:R.md,padding:14,marginBottom:16}}>
                <Text style={{fontSize:13,color:C.text,lineHeight:21}}>
                  {lang==='ru'
                    ?`Уважаемые родители! Ваш ребёнок (${notifModal.name}), студент группы ПО-112 ЕАТК, сегодня ${notifModal.status==='absent'?'отсутствует на занятиях':notifModal.status==='late'?'опоздал на занятия':'имеет проблему с посещаемостью'}. Пожалуйста, свяжитесь с куратором: Куралай Бисеновна, +77078780466`
                    :`Құрметті ата-аналар! Сіздің балаңыз (${notifModal.name}), ЕАТК ПО-112 тобының студенті, бүгін ${notifModal.status==='absent'?'сабаққа келмеді':notifModal.status==='late'?'сабаққа кешікті':'қатысу мәселесі бар'}. Куратормен байланысыңыз: Куралай Бисеновна, +77078780466`
                  }
                </Text>
              </View>
              <TouchableOpacity onPress={()=>{setNotifModal(null);Alert.alert('✓',lang==='ru'?'Уведомление отправлено':'Хабарлама жіберілді');}}
                style={{backgroundColor:C.primary,borderRadius:R.md,padding:14,alignItems:'center',marginBottom:8}}>
                <Text style={{color:'#fff',fontSize:14,fontWeight:'700'}}>{lang==='ru'?'✓ Отправить':'✓ Жіберу'}</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={()=>setNotifModal(null)} style={{paddingVertical:10,alignItems:'center'}}>
                <Text style={{fontSize:14,color:C.textSub}}>{lang==='ru'?'Отмена':'Болдырмау'}</Text>
              </TouchableOpacity>
            </>}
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
  notifBadge:{backgroundColor:C.danger,borderRadius:99,minWidth:22,height:22,alignItems:'center',justifyContent:'center',paddingHorizontal:5},
  notifBadgeTxt:{fontSize:12,color:'#fff',fontWeight:'800'},
  modalOverlay:{flex:1,backgroundColor:'rgba(0,0,0,0.45)',justifyContent:'flex-end'},
  modalBox:{backgroundColor:C.surface,borderTopLeftRadius:24,borderTopRightRadius:24,padding:20,paddingBottom:36},
});
