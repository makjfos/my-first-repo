<template>
  <div class="home-container">
    <header class="app-header">
      <h1>用户管理系统</h1>
      <div class="user-info">
        <span>当前用户: {{ currentUser }}</span>
        <span class="role-badge" :class="userRoleBadgeClass">{{ userRole }}</span>
        <button @click="showLogoutConfirm = true" class="btn-logout">退出</button>
      </div>
    </header>
    
    <main class="app-main">
      <div class="sidebar">
        <ul class="sidebar-menu">
          <li>
            <router-link to="/home/organizations">组织管理</router-link>
          </li>
          <li>
            <router-link to="/home/schools">学校管理</router-link>
          </li>
          <li>
            <router-link to="/home/users">用户管理</router-link>
          </li>
        </ul>
      </div>
      
      <div class="content">
        <router-view></router-view>
      </div>
    </main>
    
    <!-- 退出确认弹窗 -->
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
  data() {
    return {
      showLogoutConfirm: false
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
    }
  },
  methods: {
    confirmLogout() {
      // 清除登录状态
      localStorage.removeItem('isLoggedIn');
      localStorage.removeItem('username');
      localStorage.removeItem('userRole');
      
      // 关闭弹窗
      this.showLogoutConfirm = false;
      
      // 重定向到登录页面
      this.$router.push('/login');
      
      // 显示退出成功提示
      this.$nextTick(() => {
        alert('您已成功退出系统');
      });
    }
  }
}
</script>

<style scoped>
.app-header {
  background: #0066cc;
  color: white;
  padding: 15px 30px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  box-shadow: 0 2px 5px rgba(0, 0, 0, 0.1);
}

.user-info {
  display: flex;
  align-items: center;
}

.role-badge {
  display: inline-block;
  padding: 5px 10px;
  border-radius: 12px;
  font-size: 14px;
  margin-left: 10px;
}

.superadmin {
  background-color: #ff9800;
  color: white;
}

.user {
  background-color: #4caf50;
  color: white;
}

.btn-logout {
  background: none;
  border: none;
  color: white;
  cursor: pointer;
  margin-left: 15px;
  font-size: 14px;
  padding: 5px 10px;
  transition: color 0.3s;
}

.btn-logout:hover {
  color: #ff9800;
}

.app-main {
  display: flex;
  min-height: calc(100vh - 70px);
}

.sidebar {
  width: 250px;
  background: #f5f7fa;
  padding: 20px 0;
  border-right: 1px solid #e0e0e0;
}

.sidebar-menu {
  list-style: none;
  padding: 0;
  margin: 0;
}

.sidebar-menu li {
  margin-bottom: 5px;
}

.sidebar-menu a {
  display: block;
  padding: 12px 20px;
  color: #333;
  text-decoration: none;
  border-left: 4px solid transparent;
  transition: all 0.3s;
}

.sidebar-menu a:hover, 
.sidebar-menu a.router-link-active {
  background: #e3f2fd;
  border-left: 4px solid #0066cc;
  color: #0066cc;
}

.content {
  flex: 1;
  padding: 30px;
  background: #f5f7fa;
}

/* 退出确认弹窗样式 */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}

.modal-box {
  background: white;
  border-radius: 8px;
  box-shadow: 0 5px 20px rgba(0, 0, 0, 0.3);
  width: 400px;
  max-width: 90%;
  animation: modal-slide 0.3s ease-out;
}

.modal-header {
  padding: 20px;
  border-bottom: 1px solid #eee;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.modal-header h3 {
  margin: 0;
  color: #333;
  font-size: 18px;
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

.modal-body {
  padding: 30px;
  text-align: center;
}

.modal-body p {
  font-size: 16px;
  color: #555;
  margin-bottom: 25px;
}

.modal-actions {
  display: flex;
  justify-content: center;
  gap: 15px;
}

.btn-confirm {
  background-color: #f44336;
  color: white;
  border: none;
  padding: 10px 25px;
  border-radius: 4px;
  font-size: 16px;
  cursor: pointer;
  transition: background-color 0.3s;
}

.btn-confirm:hover {
  background-color: #d32f2f;
}

.btn-cancel {
  background-color: #e0e0e0;
  color: #333;
  border: none;
  padding: 10px 25px;
  border-radius: 4px;
  font-size: 16px;
  cursor: pointer;
  transition: background-color 0.3s;
}

.btn-cancel:hover {
  background-color: #cfcfcf;
}

/* 动画效果 */
.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.3s;
}

.modal-fade-enter,
.modal-fade-leave-to {
  opacity: 0;
}

@keyframes modal-slide {
  from {
    transform: translateY(-20px);
    opacity: 0;
  }
  to {
    transform: translateY(0);
    opacity: 1;
  }
}
</style>