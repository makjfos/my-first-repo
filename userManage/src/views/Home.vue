<template>
  <div class="home-container">
    <div v-if="showWelcomeBar" class="welcome-bar">
      <div class="welcome-content">
        <span class="welcome-text">👋 欢迎回来，{{ currentUser }}！今天是 {{ currentDate }}。</span>
        <span class="welcome-hint">祝您工作愉快！</span>
        <button @click="closeWelcomeBar" class="close-welcome-btn">×</button>
      </div>
    </div>

    <header class="app-header">
      <div class="header-content">
        <h1 class="app-title">
          <i class="icon-logo"></i>
          用户管理系统
        </h1>
        <div class="user-info">
          <span>当前用户: {{ currentUser }}</span>
          <span class="role-badge" :class="userRoleBadgeClass">{{ userRole }}</span>
          <button @click="showLogoutConfirm = true" class="btn-logout">退出</button>
        </div>
      </div>
    </header>

    <main class="app-main">
      <div class="sidebar">
        <ul class="sidebar-menu">
          <li>
            <router-link to="/home/organizations">
              <i class="icon-org"></i>
              组织管理
            </router-link>
          </li>
          <li>
            <router-link to="/home/schools">
              <i class="icon-school"></i>
              学校管理
            </router-link>
          </li>
          <li>
            <router-link to="/home/users">
              <i class="icon-user"></i>
              用户管理
            </router-link>
          </li>
        </ul>
      </div>
      <div class="content">
        <router-view></router-view>
      </div>
    </main>

    <transition name="modal-fade">
      <div v-if="showLogoutConfirm" class="modal-overlay" @click.self="showLogoutConfirm = false">
        <div class="modal-box">
          <div class="modal-header">
            <h3>确认退出</h3>
            <button class="close-btn" @click="showLogoutConfirm = false">&times;</button>
          </div>
          <div class="modal-body">
            <p>您确定要退出系统吗？</p>
            <div class="modal-actions">
              <button @click="confirmLogout" class="btn-confirm">确认退出</button>
              <button @click="showLogoutConfirm = false" class="btn-cancel">取消</button>
            </div>
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>

<script>
export default {
  name: 'Home',
  data() {
    return {
      showLogoutConfirm: false,
      showWelcomeBar: true,
      welcomeBarTimeout: null
    }
  },
  computed: {
    currentUser() {
      return localStorage.getItem('username') || '系统用户';
    },
    userRole() {
      const role = localStorage.getItem('userRole');
      return role === 'superadmin' ? '超级管理员' : '普通用户';
    },
    userRoleBadgeClass() {
      return this.userRole === '超级管理员' ? 'superadmin' : 'user';
    },
    currentDate() {
      const now = new Date();
      return now.toLocaleDateString('zh-CN', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        weekday: 'long'
      });
    }
  },
  mounted() {
    this.welcomeBarTimeout = setTimeout(() => {
      this.closeWelcomeBar();
    }, 5000);
  },
  beforeDestroy() {
    if (this.welcomeBarTimeout) {
      clearTimeout(this.welcomeBarTimeout);
    }
  },
  methods: {
    confirmLogout() {
      localStorage.removeItem('isLoggedIn');
      localStorage.removeItem('username');
      localStorage.removeItem('userRole');
      this.showLogoutConfirm = false;
      this.$router.push('/login');
      this.$nextTick(() => {
        alert('您已成功退出系统');
      });
    },
    closeWelcomeBar() {
      this.showWelcomeBar = false;
      if (this.welcomeBarTimeout) {
        clearTimeout(this.welcomeBarTimeout);
      }
    }
  }
}
</script>

<style scoped>
body.dark-theme {
  background-color: #121212;
  color: #e0e0e0;
}

.home-container {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background-color: #f0f2f5;
  transition: background-color 0.3s ease;
}

.welcome-bar {
  background: linear-gradient(135deg, #6a11cb 0%, #2575fc 100%);
  color: white;
  padding: 12px 0;
  animation: slideDown 0.4s ease;
  position: relative;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}

@keyframes slideDown {
  from { top: -60px; opacity: 0; }
  to { top: 0; opacity: 1; }
}

.welcome-content {
  display: flex;
  justify-content: center;
  align-items: center;
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 20px;
  gap: 15px;
}

.welcome-text {
  font-size: 15px;
  font-weight: 500;
  flex: 1;
}

.welcome-hint {
  font-size: 14px;
  opacity: 0.9;
  font-style: italic;
}

.close-welcome-btn {
  background: none;
  border: none;
  color: white;
  font-size: 20px;
  cursor: pointer;
  padding: 2px 6px;
  border-radius: 50%;
  transition: all 0.2s;
  margin-left: 10px;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.close-welcome-btn:hover {
  background-color: rgba(255, 255, 255, 0.2);
  transform: rotate(90deg);
}

.app-header {
  background: linear-gradient(135deg, #0066cc, #004a99);
  color: white;
  padding: 0;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.15);
  position: sticky;
  top: 0;
  z-index: 999;
  transition: background 0.3s ease;
}

.dark-theme .app-header {
  background: linear-gradient(135deg, #1a237e, #0d47a1);
}

.header-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px 30px;
}

.app-title {
  display: flex;
  align-items: center;
  margin: 0;
  font-size: 1.5em;
  font-weight: 600;
}

.icon-logo {
  display: inline-block;
  width: 24px;
  height: 24px;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='%23ffffff' d='M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5'/%3E%3C/svg%3E");
  background-size: contain;
  background-repeat: no-repeat;
  margin-right: 10px;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 15px;
}

.role-badge {
  display: inline-block;
  padding: 5px 10px;
  border-radius: 12px;
  font-size: 14px;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.superadmin {
  background: linear-gradient(135deg, #ff9800, #f57c00);
  color: white;
}

.user {
  background: linear-gradient(135deg, #4caf50, #2e7d32);
  color: white;
}

.btn-logout {
  background: rgba(244, 67, 54, 0.2);
  border: none;
  color: white;
  cursor: pointer;
  margin-left: 10px;
  font-size: 14px;
  padding: 8px 12px;
  border-radius: 6px;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  justify-content: center;
}

.btn-logout:hover {
  background: rgba(244, 67, 54, 0.3);
  transform: translateY(-2px);
}

.app-main {
  display: flex;
  flex: 1;
  min-height: calc(100vh - 100px);
}

.sidebar {
  width: 260px;
  background: #ffffff;
  padding: 20px 0;
  border-right: 1px solid #e0e0e0;
  box-shadow: 2px 0 5px rgba(0, 0, 0, 0.05);
  transition: background-color 0.3s ease;
}

.dark-theme .sidebar {
  background: #1e1e1e;
  border-right-color: #444;
}

.sidebar-menu {
  list-style: none;
  padding: 0;
  margin: 0;
}

.sidebar-menu li {
  margin-bottom: 2px;
}

.sidebar-menu a {
  display: flex;
  align-items: center;
  padding: 14px 20px;
  color: #333;
  text-decoration: none;
  border-left: 4px solid transparent;
  transition: all 0.3s ease;
  font-size: 15px;
}

.dark-theme .sidebar-menu a {
  color: #e0e0e0;
}

.sidebar-menu a:hover,
.sidebar-menu a.router-link-active {
  background: linear-gradient(to right, #e3f2fd, #bbdefb);
  border-left: 4px solid #0066cc;
  color: #0066cc;
  transform: translateX(4px);
}

.dark-theme .sidebar-menu a:hover,
.dark-theme .sidebar-menu a.router-link-active {
  background: linear-gradient(to right, #1a237e, #0d47a1);
  color: #64b5f6;
}

.icon-org::before { content: "🏢"; margin-right: 10px; font-size: 18px; }
.icon-school::before { content: "🏫"; margin-right: 10px; font-size: 18px; }
.icon-user::before { content: "👤"; margin-right: 10px; font-size: 18px; }

.content {
  flex: 1;
  padding: 30px;
  background: #f5f7fa;
  transition: background-color 0.3s ease;
}

.dark-theme .content {
  background: #121212;
}

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.6);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
  animation: fadeIn 0.3s ease;
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

.modal-box {
  background: white;
  border-radius: 10px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
  width: 420px;
  max-width: 90%;
  animation: modalSlideIn 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
  transition: background-color 0.3s ease;
}

.dark-theme .modal-box {
  background: #1e1e1e;
  color: #e0e0e0;
}

@keyframes modalSlideIn {
  from { transform: scale(0.9); opacity: 0; }
  to { transform: scale(1); opacity: 1; }
}

.modal-header {
  padding: 20px;
  border-bottom: 1px solid #eee;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-radius: 10px 10px 0 0;
}

.dark-theme .modal-header {
  border-bottom-color: #444;
}

.modal-header h3 {
  margin: 0;
  color: #333;
  font-size: 1.2em;
}

.dark-theme .modal-header h3 {
  color: #e0e0e0;
}

.close-btn {
  background: none;
  border: none;
  font-size: 24px;
  color: #999;
  cursor: pointer;
  padding: 0;
  width: 30px;
  height: 30px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  transition: all 0.2s;
}

.close-btn:hover {
  background-color: #f5f5f5;
  color: #333;
}

.dark-theme .close-btn:hover {
  background-color: #333;
  color: #fff;
}

.modal-body {
  padding: 30px;
  text-align: center;
}

.modal-body p {
  font-size: 16px;
  color: #555;
  margin-bottom: 25px;
  line-height: 1.5;
}

.dark-theme .modal-body p {
  color: #cccccc;
}

.modal-actions {
  display: flex;
  justify-content: center;
  gap: 15px;
}

.btn-confirm, .btn-cancel {
  padding: 12px 25px;
  border: none;
  border-radius: 6px;
  font-size: 16px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
  min-width: 100px;
}

.btn-confirm {
  background: linear-gradient(135deg, #f44336, #d32f2f);
  color: white;
}

.btn-confirm:hover {
  background: linear-gradient(135deg, #d32f2f, #b71c1c);
  transform: translateY(-2px);
  box-shadow: 0 4px 10px rgba(244, 67, 54, 0.3);
}

.btn-cancel {
  background: #e0e0e0;
  color: #333;
}

.dark-theme .btn-cancel {
  background: #333;
  color: #e0e0e0;
}

.btn-cancel:hover {
  background: #d0d0d0;
  transform: translateY(-2px);
}

.dark-theme .btn-cancel:hover {
  background: #444;
}

.modal-fade-enter-active, .modal-fade-leave-active {
  transition: opacity 0.3s;
}

.modal-fade-enter, .modal-fade-leave-to {
  opacity: 0;
}
</style>