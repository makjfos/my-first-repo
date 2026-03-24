import axios from 'axios'

const api = axios.create({
  baseURL: process.env.VUE_APP_API_URL || '/api',
  timeout: 10000
})

// 请求拦截器
api.interceptors.request.use(
  config => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  error => {
    return Promise.reject(error)
  }
)

// 响应拦截器
api.interceptors.response.use(
  response => response.data,
  error => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('isSuperAdmin')
      localStorage.removeItem('userInfo')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export default {
  // 登录
  login(data) {
    return api.post('/login', data)
  },
  
  // 退出登录
  logout() {
    return api.post('/logout')
  },
  
  // 组织管理
  getOrganizations(params) {
    return api.get('/organizations', { params })
  },
  createOrganization(data) {
    return api.post('/organizations', data)
  },
  updateOrganization(id, data) {
    return api.put(`/organizations/${id}`, data)
  },
  deleteOrganization(id) {
    return api.delete(`/organizations/${id}`)
  },
  
  // 学校管理
  getSchools(params) {
    return api.get('/schools', { params })
  },
  createSchool(data) {
    return api.post('/schools', data)
  },
  updateSchool(id, data) {
    return api.put(`/schools/${id}`, data)
  },
  deleteSchool(id) {
    return api.delete(`/schools/${id}`)
  },
  
  // 用户管理
  getUsers(params) {
    return api.get('/users', { params })
  },
  createUser(data) {
    return api.post('/users', data)
  },
  updateUser(id, data) {
    return api.put(`/users/${id}`, data)
  },
  deleteUser(id) {
    return api.delete(`/users/${id}`)
  },
  resetPassword(id, data) {
    return api.post(`/users/${id}/reset-password`, data)
  },
  setUserRole(id, data) {
    return api.put(`/users/${id}/role`, data)
  }
}