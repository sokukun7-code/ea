// src/api.js
import AsyncStorage from '@react-native-async-storage/async-storage';

// Замени на IP своего компьютера когда запустишь сервер
// Например: http://192.168.1.5:8000
export const BASE_URL = 'http://192.168.1.100:8000';

async function getToken() {
  return await AsyncStorage.getItem('token');
}

async function request(method, path, body = null) {
  const token = await getToken();
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const opts = { method, headers };
  if (body) opts.body = JSON.stringify(body);

  try {
    const res = await fetch(`${BASE_URL}${path}`, opts);
    if (res.status === 401) {
      await AsyncStorage.removeItem('token');
      throw { code: 401, message: 'Сессия истекла' };
    }
    const data = await res.json();
    if (!res.ok) throw { code: res.status, message: data.detail || 'Ошибка сервера' };
    return data;
  } catch (e) {
    if (e.code) throw e;
    throw { code: 0, message: 'Нет подключения к серверу. Проверь IP адрес.' };
  }
}

export const API = {
  // Auth
  login: (username, password) => request('POST', '/auth/login', { username, password }),
  me: () => request('GET', '/auth/me'),

  // Schedule
  getSchedule: () => request('GET', '/schedule'),

  // Students (curator/admin)
  getStudents: () => request('GET', '/students'),
  getTodayAttendance: () => request('GET', '/attendance/today'),

  // Attendance
  markStudent: (student_id, status) => request('POST', '/attendance/mark', { student_id, status }),
  markMe: () => request('POST', '/attendance/mark-me'),
  myAttendance: () => request('GET', '/attendance/my'),

  // Notifications
  getNotifications: () => request('GET', '/notifications'),
  readNotif: (id) => request('POST', `/notifications/read/${id}`),
  readAllNotifs: () => request('POST', '/notifications/read-all'),

  // Replacement
  requestReplacement: (data) => request('POST', '/replacement/request', data),
  confirmReplacement: (id, name) => request('POST', `/replacement/confirm/${id}?replacement_name=${encodeURIComponent(name)}`),
  getReplacements: () => request('GET', '/replacement/list'),

  // Teachers
  getTeachers: () => request('GET', '/teachers'),

  // Stats
  getStats: () => request('GET', '/stats'),
};
