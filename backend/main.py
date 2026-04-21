#!/usr/bin/env python3
# backend/main.py — ЕАТК CollegeTrack Backend
from fastapi import FastAPI, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, date
import json, hashlib, jwt, os, time

SECRET = "eatk_secret_2025"
app = FastAPI(title="ЕАТК CollegeTrack API")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])
security = HTTPBearer()

# ─── БАЗА ДАННЫХ (в памяти, для хакатона) ────────────────────────────────────
USERS = {
    # Куратор
    "kuralai": {"id": "u0", "password": hash("kuralai123"), "role": "curator", "name": "Куралай Бисеновна", "phone": "+77078780466", "group": "ПО-112"},
    # Студенты
    "edil.qiyash":       {"id":"s1",  "password":hash("edil123"),       "role":"student","name":"Қияш Еділ",              "phone":"87071427661",  "group":"ПО-112"},
    "elaman.kurman":     {"id":"s2",  "password":hash("elaman123"),     "role":"student","name":"Құрманбек Еламан",        "phone":"87056625839",  "group":"ПО-112"},
    "dilnaz.seis":       {"id":"s3",  "password":hash("dilnaz123"),     "role":"student","name":"Сейсенбай Дильназ",       "phone":"87716115088",  "group":"ПО-112"},
    "ayazhan.raz":       {"id":"s4",  "password":hash("ayazhan123"),    "role":"student","name":"Разқұл Аяжан",            "phone":"877074262094", "group":"ПО-112"},
    "arsen.baig":        {"id":"s5",  "password":hash("arsen123"),      "role":"student","name":"Байғазы Арсен",           "phone":"87087020245",  "group":"ПО-112"},
    "nurbolat.syez":     {"id":"s6",  "password":hash("nurbolat123"),   "role":"student","name":"Съезханұлы Нурболат",     "phone":"87000901907",  "group":"ПО-112"},
    "elnur.bol":         {"id":"s7",  "password":hash("elnur123"),      "role":"student","name":"Болысбек Елнұр",          "phone":"87076337943",  "group":"ПО-112"},
    "diyar.eliev":       {"id":"s8",  "password":hash("diyar123"),      "role":"student","name":"Елиев Дияр",              "phone":"87072256536",  "group":"ПО-112"},
    "dariya.kurb":       {"id":"s9",  "password":hash("dariya123"),     "role":"student","name":"Курбанбаева Дария",       "phone":"87088353207",  "group":"ПО-112"},
    "moldir.musa":       {"id":"s10", "password":hash("moldir123"),     "role":"student","name":"Мұса Мөлдір",             "phone":"87788038821",  "group":"ПО-112"},
    "sanzhar.makh":      {"id":"s11", "password":hash("sanzhar123"),    "role":"student","name":"Махабат Санжар",          "phone":"87712692427",  "group":"ПО-112"},
    "meiram.turs":       {"id":"s12", "password":hash("meiram123"),     "role":"student","name":"Тұрсын Мейрамбек",        "phone":"87716875164",  "group":"ПО-112"},
    "nurganym.kozh":     {"id":"s13", "password":hash("nurganym123"),   "role":"student","name":"Кожакметова Нурғаным",    "phone":"87079357200",  "group":"ПО-112"},
    "zahra.zakh":        {"id":"s14", "password":hash("zahra123"),      "role":"student","name":"Захруллаева Захра",       "phone":"87712421159",  "group":"ПО-112"},
    "nuriddin.yar":      {"id":"s15", "password":hash("nuriddin123"),   "role":"student","name":"Ярмуамет Нуриддин",       "phone":"87470560309",  "group":"ПО-112"},
    "rasul.sop":         {"id":"s16", "password":hash("rasul123"),      "role":"student","name":"Сопиков Расул",           "phone":"87785988412",  "group":"ПО-112"},
    "ersultan.sug":      {"id":"s17", "password":hash("ersultan123"),   "role":"student","name":"Сүгіржан Ерсұлтан",       "phone":"87472778484",  "group":"ПО-112"},
    "ainur.makh":        {"id":"s18", "password":hash("ainur123"),      "role":"student","name":"Махсұт Айнұр",            "phone":"87073349745",  "group":"ПО-112"},
    "aisulu.qat":        {"id":"s19", "password":hash("aisulu123"),     "role":"student","name":"Қатиет Айсұлу",           "phone":"87472654667",  "group":"ПО-112"},
    "ruslan.tur":        {"id":"s20", "password":hash("ruslan123"),     "role":"student","name":"Тұрмағанбет Руслан",       "phone":"87760706054",  "group":"ПО-112"},
    "madina.kas":        {"id":"s21", "password":hash("madina123"),     "role":"student","name":"Касыбаева Мадина",         "phone":"87066063108",  "group":"ПО-112"},
    "esbosyn.bek":       {"id":"s22", "password":hash("esbosyn123"),    "role":"student","name":"Бекбосын Есбосын",         "phone":"87082400734",  "group":"ПО-112"},
    "sezim.bau":         {"id":"s23", "password":hash("sezim123"),      "role":"student","name":"Баубек Сезім",             "phone":"87761199440",  "group":"ПО-112"},
    # Учителя
    "ibraeva":    {"id":"t1","password":hash("ibraeva123"),  "role":"teacher","name":"Ибраева Галиянбану",          "phone":"+77752635976","subject":"Русский язык/Литература"},
    "tolkyn":     {"id":"t2","password":hash("tolkyn123"),   "role":"teacher","name":"Мұқсиева Толқын Гүлімовна",   "phone":"+77765459594","subject":"Математика/Алгебра"},
    "begazimov":  {"id":"t3","password":hash("begazim123"),  "role":"teacher","name":"Бегазимов Данияр",            "phone":"+77082910589","subject":"Информатика/Python/JS"},
    "utebayeva":  {"id":"t4","password":hash("utebay123"),   "role":"teacher","name":"Утебаева Айнаш",              "phone":"+77027281327","subject":"Английский язык"},
    "kozhamb":    {"id":"t5","password":hash("kozhamb123"),  "role":"teacher","name":"Кожамбекова Айман",           "phone":"+77788038821","subject":"Графика/Жобалау"},
    # Админ
    "admin":      {"id":"a1","password":hash("admin2025"),   "role":"admin",  "name":"Администратор ЕАТК",          "phone":"","subject":""},
}

# Посещаемость в памяти: {date: {student_id: status}}
ATTENDANCE = {}
# Уведомления: [{id, to_user, text, time, read}]
NOTIFICATIONS = []
# Замены: [{id, lesson_id, original_teacher, replacement, status, time}]
REPLACEMENTS = []

notif_id_counter = 1

def hash(s): return hashlib.sha256(s.encode()).hexdigest()[:16]
def make_token(user_id, role): return jwt.encode({"id": user_id, "role": role, "exp": time.time()+86400*7}, SECRET, algorithm="HS256")
def verify_token(creds: HTTPAuthorizationCredentials = Depends(security)):
    try: return jwt.decode(creds.credentials, SECRET, algorithms=["HS256"])
    except: raise HTTPException(401, "Неверный токен")

# ─── РАСПИСАНИЕ ───────────────────────────────────────────────────────────────
SCHEDULE = {
    "Дүйсенбі/Понедельник": [
        {"time":"08:00-08:50","subject_kz":"Орыс тілі ж/е әдебиеті","subject_ru":"Русский язык и литература","teacher":"Ибраева Г.","cab":"209","code":"ЖБП 3"},
        {"time":"08:55-09:45","subject_kz":"Информатика","subject_ru":"Информатика","teacher":"Бегазимов Д.","cab":"209","code":"ЖБП 6"},
        {"time":"09:50-10:40","subject_kz":"Математика","subject_ru":"Математика","teacher":"Мүксиева Т.","cab":"209","code":"ЖБП 5"},
        {"time":"10:40-11:00","subject_kz":"Үзіліс","subject_ru":"Обед","teacher":"","cab":"","code":""},
        {"time":"11:00-11:50","subject_kz":"Графика ж/е жобалау","subject_ru":"Графика и проектирование","teacher":"Кожамбекова А.","cab":"209","code":"ЖБП 14"},
        {"time":"11:55-12:45","subject_kz":"Ф.П.Жүнелік бағдарламау","subject_ru":"Ф.П.Оздоровительное программирование","teacher":"Меирбек С.","cab":"209","code":"ФП"},
    ],
    "Сейсенбі/Вторник": [
        {"time":"08:00-08:50","subject_kz":"Алғашқы әскери дайындық","subject_ru":"Начальная военная подготовка","teacher":"Алишеров К.","cab":"209","code":"ЖБП 9"},
        {"time":"08:55-09:45","subject_kz":"Python бағдарламалау тілінің негіздері","subject_ru":"Основы Python","teacher":"Бегазимов Д.","cab":"209","code":"ОН 1.1"},
        {"time":"09:50-10:40","subject_kz":"JavaScript ж/е оның фреймворктері","subject_ru":"JavaScript и фреймворки","teacher":"Бегазимов Д.","cab":"209","code":"ОН 1.3"},
        {"time":"10:40-11:00","subject_kz":"Үзіліс","subject_ru":"Обед","teacher":"","cab":"","code":""},
        {"time":"11:00-11:50","subject_kz":"Қазақ әдебиеті","subject_ru":"Казахская литература","teacher":"Шестаева Ж.","cab":"209","code":"ЖБП 2"},
        {"time":"11:55-12:45","subject_kz":"Топ сағаты","subject_ru":"Час куратора","teacher":"Бердан У.","cab":"209","code":""},
    ],
    "Сәрсенбі/Среда": [
        {"time":"08:00-08:50","subject_kz":"Химия","subject_ru":"Химия","teacher":"Конжасарова Г.","cab":"209","code":"ЖБП 11"},
        {"time":"08:55-09:45","subject_kz":"Дүние жүзі тарихы","subject_ru":"Всемирная история","teacher":"Дюсембекова М.","cab":"209","code":"ЖБП 15"},
        {"time":"09:50-10:40","subject_kz":"Биология","subject_ru":"Биология","teacher":"Рахымбек А.","cab":"209","code":"ЖБП 12"},
        {"time":"10:40-11:00","subject_kz":"Үзіліс","subject_ru":"Обед","teacher":"","cab":"","code":""},
        {"time":"11:00-11:50","subject_kz":"Жаһандық құзыреттілік","subject_ru":"Глобальная компетентность","teacher":"Шестаева Ж.","cab":"209","code":"ЖБП 16"},
        {"time":"12:50-13:40","subject_kz":"Бағдарламалық жасақтаманы әзірлеу технологиясы","subject_ru":"Технология разработки ПО","teacher":"Бегазимов Д.","cab":"209","code":"ОН 1.2"},
    ],
    "Бейсенбі/Четверг": [
        {"time":"08:00-08:50","subject_kz":"Дене тәрбиесі","subject_ru":"Физкультура","teacher":"Ихсанов У.","cab":"Спортзал","code":"ЖБП 8"},
        {"time":"08:55-09:45","subject_kz":"Шет тілі","subject_ru":"Иностранный язык","teacher":"Дармеш Н.","cab":"209","code":"ЖБП 4"},
        {"time":"09:50-10:40","subject_kz":"Қазақ тілі","subject_ru":"Казахский язык","teacher":"Рахымбай Мадина","cab":"209","code":"ЖБП 1"},
        {"time":"10:45-11:00","subject_kz":"Үзіліс","subject_ru":"Обед","teacher":"","cab":"","code":""},
        {"time":"11:00-11:50","subject_kz":"Информатика теориясы","subject_ru":"Теория информатики","teacher":"Бегазимов Д.","cab":"209","code":"ЖБП 6"},
        {"time":"11:55-12:45","subject_kz":"Математика","subject_ru":"Математика","teacher":"Мүксиева Т.","cab":"209","code":"ЖБП 5"},
        {"time":"12:50-13:40","subject_kz":"Контент-менеджмент жүйелері","subject_ru":"Системы контент-менеджмента","teacher":"Бегазимов Д.","cab":"209","code":"ОН 1.4"},
    ],
    "Жұма/Пятница": [
        {"time":"08:00-08:50","subject_kz":"Қазақстан тарихы","subject_ru":"История Казахстана","teacher":"Арынов М.","cab":"209","code":"ЖБП 7"},
        {"time":"08:55-09:45","subject_kz":"Қазақ тілі","subject_ru":"Казахский язык","teacher":"Рахымбай Мадина","cab":"209","code":"ЖБП 1"},
        {"time":"09:50-10:40","subject_kz":"Орыс тілі ж/е әдебиеті","subject_ru":"Русский язык и литература","teacher":"Ибраева Г.","cab":"209","code":"ЖБП 5"},
        {"time":"10:40-11:00","subject_kz":"Үзіліс","subject_ru":"Обед","teacher":"","cab":"","code":""},
        {"time":"11:00-11:50","subject_kz":"Дене тәрбиесі","subject_ru":"Физкультура","teacher":"Ихсанов У.","cab":"Спортзал","code":"ЖБП 8"},
        {"time":"11:55-12:45","subject_kz":"Физика","subject_ru":"Физика","teacher":"","cab":"209","code":"ЖБП 10"},
    ],
}

STUDENTS_LIST = [u for u in USERS.values() if u["role"] == "student"]
TEACHERS_LIST = [u for u in USERS.values() if u["role"] == "teacher"]

# ─── МОДЕЛИ ───────────────────────────────────────────────────────────────────
class LoginModel(BaseModel):
    username: str
    password: str

class AttendanceModel(BaseModel):
    student_id: str
    status: str  # present / absent / late / excused
    date: Optional[str] = None

class ReplacementModel(BaseModel):
    day: str
    lesson_time: str
    subject: str
    reason: str
    replacement_teacher_name: str

class NotifModel(BaseModel):
    to_user_id: str
    text: str

# ─── AUTH ─────────────────────────────────────────────────────────────────────
@app.post("/auth/login")
def login(data: LoginModel):
    user = USERS.get(data.username)
    if not user or user["password"] != hash(data.password):
        raise HTTPException(401, "Неверный логин или пароль")
    token = make_token(user["id"], user["role"])
    return {"token": token, "user": {k:v for k,v in user.items() if k != "password"}, "username": data.username}

@app.get("/auth/me")
def me(token=Depends(verify_token)):
    for username, user in USERS.items():
        if user["id"] == token["id"]:
            return {k:v for k,v in user.items() if k != "password"}
    raise HTTPException(404, "Пользователь не найден")

# ─── РАСПИСАНИЕ ───────────────────────────────────────────────────────────────
@app.get("/schedule")
def get_schedule(token=Depends(verify_token)):
    return SCHEDULE

@app.get("/schedule/{day}")
def get_day_schedule(day: str, token=Depends(verify_token)):
    for key in SCHEDULE:
        if day.lower() in key.lower():
            return {"day": key, "lessons": SCHEDULE[key]}
    raise HTTPException(404, "День не найден")

# ─── СТУДЕНТЫ (для куратора) ──────────────────────────────────────────────────
@app.get("/students")
def get_students(token=Depends(verify_token)):
    if token["role"] not in ["curator", "admin"]:
        raise HTTPException(403, "Нет доступа")
    today = date.today().isoformat()
    today_att = ATTENDANCE.get(today, {})
    result = []
    for u in STUDENTS_LIST:
        result.append({
            "id": u["id"], "name": u["name"], "phone": u["phone"], "group": u["group"],
            "status": today_att.get(u["id"], "absent")
        })
    return result

# ─── ПОСЕЩАЕМОСТЬ ─────────────────────────────────────────────────────────────
@app.post("/attendance/mark")
def mark_attendance(data: AttendanceModel, token=Depends(verify_token)):
    global notif_id_counter
    att_date = data.date or date.today().isoformat()
    if att_date not in ATTENDANCE:
        ATTENDANCE[att_date] = {}
    ATTENDANCE[att_date][data.student_id] = data.status

    # Найти студента
    student = next((u for u in STUDENTS_LIST if u["id"] == data.student_id), None)
    if not student: raise HTTPException(404, "Студент не найден")

    # Найти куратора и отправить уведомление
    curator = next((u for u in USERS.values() if u["role"] == "curator"), None)
    if curator:
        status_text = {"present": "келді ✅", "absent": "жоқ ❌", "late": "кешікті ⏰", "excused": "дәлелді себеп 📋"}.get(data.status, data.status)
        status_ru = {"present": "присутствует ✅", "absent": "отсутствует ❌", "late": "опоздал ⏰", "excused": "уважительная причина 📋"}.get(data.status, data.status)
        NOTIFICATIONS.append({
            "id": str(notif_id_counter), "to": curator["id"],
            "text_kz": f"📍 {student['name']} бүгін {status_text}",
            "text_ru": f"📍 {student['name']} сегодня {status_ru}",
            "time": datetime.now().strftime("%H:%M"), "read": False, "type": data.status
        })
        notif_id_counter += 1
    return {"ok": True, "message": f"Статус {data.student_id} обновлён: {data.status}"}

@app.post("/attendance/mark-me")
def mark_me(token=Depends(verify_token)):
    """Студент сам отмечается"""
    global notif_id_counter
    student = next((u for u in STUDENTS_LIST if u["id"] == token["id"]), None)
    if not student: raise HTTPException(403, "Только для студентов")
    today = date.today().isoformat()
    if today not in ATTENDANCE: ATTENDANCE[today] = {}
    ATTENDANCE[today][token["id"]] = "present"

    curator = next((u for u in USERS.values() if u["role"] == "curator"), None)
    if curator:
        NOTIFICATIONS.append({
            "id": str(notif_id_counter), "to": curator["id"],
            "text_kz": f"✅ {student['name']} колледжге келді",
            "text_ru": f"✅ {student['name']} пришёл в колледж",
            "time": datetime.now().strftime("%H:%M"), "read": False, "type": "present"
        })
        notif_id_counter += 1
    return {"ok": True}

@app.get("/attendance/my")
def my_attendance(token=Depends(verify_token)):
    result = []
    for att_date, records in sorted(ATTENDANCE.items(), reverse=True):
        if token["id"] in records:
            result.append({"date": att_date, "status": records[token["id"]]})
    return result

@app.get("/attendance/today")
def today_attendance(token=Depends(verify_token)):
    if token["role"] not in ["curator", "admin"]: raise HTTPException(403)
    today = date.today().isoformat()
    today_att = ATTENDANCE.get(today, {})
    result = {"present": 0, "absent": 0, "late": 0, "excused": 0, "total": len(STUDENTS_LIST), "students": []}
    for u in STUDENTS_LIST:
        st = today_att.get(u["id"], "absent")
        result[st] = result.get(st, 0) + 1
        result["students"].append({"id": u["id"], "name": u["name"], "phone": u["phone"], "status": st})
    return result

# ─── УВЕДОМЛЕНИЯ ─────────────────────────────────────────────────────────────
@app.get("/notifications")
def get_notifications(token=Depends(verify_token)):
    my = [n for n in NOTIFICATIONS if n["to"] == token["id"]]
    return sorted(my, key=lambda x: x["id"], reverse=True)

@app.post("/notifications/read/{notif_id}")
def read_notif(notif_id: str, token=Depends(verify_token)):
    for n in NOTIFICATIONS:
        if n["id"] == notif_id and n["to"] == token["id"]:
            n["read"] = True
    return {"ok": True}

@app.post("/notifications/read-all")
def read_all(token=Depends(verify_token)):
    for n in NOTIFICATIONS:
        if n["to"] == token["id"]: n["read"] = True
    return {"ok": True}

# ─── ИИ ЗАМЕНА УЧИТЕЛЯ ───────────────────────────────────────────────────────
@app.post("/replacement/request")
def request_replacement(data: ReplacementModel, token=Depends(verify_token)):
    global notif_id_counter
    if token["role"] != "teacher": raise HTTPException(403, "Только для учителей")

    teacher = next((u for u in TEACHERS_LIST if u["id"] == token["id"]), None)
    if not teacher: raise HTTPException(404)

    # ИИ логика — ищем свободного учителя по предмету
    free_teachers = []
    for t in TEACHERS_LIST:
        if t["id"] != token["id"]:
            # Проверяем не занят ли в это время
            is_busy = False
            for day_lessons in SCHEDULE.values():
                for lesson in day_lessons:
                    if lesson["teacher"] and t["name"].split()[0] in lesson["teacher"] and lesson["time"] == data.lesson_time:
                        is_busy = True
            if not is_busy:
                match_score = 100 if data.subject.lower() in t["subject"].lower() else 60
                free_teachers.append({**{k:v for k,v in t.items() if k != "password"}, "match": match_score})

    free_teachers.sort(key=lambda x: x["match"], reverse=True)

    repl_id = str(len(REPLACEMENTS) + 1)
    REPLACEMENTS.append({
        "id": repl_id, "day": data.day, "time": data.lesson_time,
        "subject": data.subject, "original_teacher": teacher["name"],
        "reason": data.reason, "status": "pending",
        "created": datetime.now().strftime("%H:%M"),
        "candidates": free_teachers[:2]
    })

    # Уведомить админа/куратора
    admin = next((u for u in USERS.values() if u["role"] == "admin"), None)
    if admin:
        NOTIFICATIONS.append({
            "id": str(notif_id_counter), "to": admin["id"],
            "text_kz": f"🤖 ЖИ: {teacher['name']} {data.lesson_time} сабағына алмастыру сұрады ({data.subject})",
            "text_ru": f"🤖 ИИ: {teacher['name']} запросил замену на {data.lesson_time} ({data.subject})",
            "time": datetime.now().strftime("%H:%M"), "read": False, "type": "ai"
        })
        notif_id_counter += 1

    return {"replacement_id": repl_id, "candidates": free_teachers[:2]}

@app.post("/replacement/confirm/{repl_id}")
def confirm_replacement(repl_id: str, replacement_name: str, token=Depends(verify_token)):
    global notif_id_counter
    repl = next((r for r in REPLACEMENTS if r["id"] == repl_id), None)
    if not repl: raise HTTPException(404)
    repl["status"] = "confirmed"
    repl["replacement_teacher"] = replacement_name

    # Уведомить всех студентов группы
    for st in STUDENTS_LIST:
        NOTIFICATIONS.append({
            "id": str(notif_id_counter), "to": st["id"],
            "text_kz": f"📢 {repl['time']} сабақ өзгерді: {repl['subject']} — {replacement_name} өткізеді",
            "text_ru": f"📢 Занятие {repl['time']} изменено: {repl['subject']} проведёт {replacement_name}",
            "time": datetime.now().strftime("%H:%M"), "read": False, "type": "replacement"
        })
        notif_id_counter += 1
    return {"ok": True}

@app.get("/replacement/list")
def get_replacements(token=Depends(verify_token)):
    return REPLACEMENTS

# ─── УЧИТЕЛЯ (для куратора/админа) ───────────────────────────────────────────
@app.get("/teachers")
def get_teachers(token=Depends(verify_token)):
    return [{k:v for k,v in t.items() if k != "password"} for t in TEACHERS_LIST]

# ─── СТАТИСТИКА ───────────────────────────────────────────────────────────────
@app.get("/stats")
def get_stats(token=Depends(verify_token)):
    today = date.today().isoformat()
    today_att = ATTENDANCE.get(today, {})
    present = sum(1 for s in STUDENTS_LIST if today_att.get(s["id"]) == "present")
    total = len(STUDENTS_LIST)
    return {
        "total_students": total, "present_today": present,
        "absent_today": total - present,
        "attendance_pct": round((present / total * 100) if total > 0 else 0),
        "total_replacements": len(REPLACEMENTS),
        "unread_notifs": sum(1 for n in NOTIFICATIONS if not n["read"])
    }

@app.get("/")
def root(): return {"status": "ЕАТК CollegeTrack API работает!", "version": "2.0"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
