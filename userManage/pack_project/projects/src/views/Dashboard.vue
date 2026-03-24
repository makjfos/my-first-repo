<template>
  <div class="dashboard">
    <header class="header">
      <div class="header-left">
        <h1>用户管理系统</h1>
      </div>
      <div class="header-right">
        <span class="user-info">欢迎，{{ currentUser?.name }}</span>
        <button @click="logout" class="logout-btn">退出登录</button>
      </div>
    </header>
    
    <div class="main-container">
      <nav class="sidebar">
        <router-link to="/dashboard/organizations" class="nav-item" active-class="active">
          <span class="icon">🏢</span>
          <span>组织列表</span>
        </router-link>
        <router-link to="/dashboard/schools" class="nav-item" active-class="active">
          <span class="icon">🏫</span>
          <span>学校列表</span>
        </router-link>
        <router-link to="/dashboard/users" class="nav-item" active-class="active">
          <span class="icon">👥</span>
          <span>用户列表</span>
        </router-link>
      </nav>
      
      <main class="content">
        <router-view />
      </main>
    </div>
  </div>
</template>

<script>
export default {
  name: 'Dashboard',
  computed: {
    currentUser() {
      const user = localStorage.getItem('currentUser')
      return user ? JSON.parse(user) : null
    }
  },
  methods: {
    logout() {
      localStorage.removeItem('isAuthenticated')
      localStorage.removeItem('currentUser')
      this.$router.push('/login')
    }
  }
}
</script>

<style scoped>
.dashboard {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.header {
  height: 60px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 30px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}

.header h1 {
  font-size: 20px;
  font-weight: 500;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 20px;
}

.user-info {
  font-size: 14px;
}

.logout-btn {
  padding: 8px 16px;
  background: rgba(255, 255, 255, 0.2);
  color: white;
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 5px;
  cursor: pointer;
  transition: all 0.3s;
}

.logout-btn:hover {
  background: rgba(255, 255, 255, 0.3);
}

.main-container {
  flex: 1;
  display: flex;
}

.sidebar {
  width: 200px;
  background: white;
  box-shadow: 2px 0 10px rgba(0, 0, 0, 0.05);
  padding: 20px 0;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 15px 25px;
  color: #666;
  text-decoration: none;
  transition: all 0.3s;
}

.nav-item:hover {
  background: #f8f9fa;
  color: #667eea;
}

.nav-item.active {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.icon {
  font-size: 18px;
}

.content {
  flex: 1;
  padding: 30px;
  background: #f5f5f5;
  overflow-y: auto;
}
</style>
