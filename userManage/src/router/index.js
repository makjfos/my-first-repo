import Vue from 'vue'
import Router from 'vue-router'
import Login from '@/components/login/Login.vue'
import Home from '@/views/Home.vue'
import OrganizationList from '@/components/organization/OrganizationList.vue'
import SchoolList from '@/components/school/SchoolList.vue'
import UserList from '@/components/user/UserList.vue'

Vue.use(Router)

// 路由守卫，检查登录状态
const requireAuth = (to, from, next) => {
  const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
  const userRole = localStorage.getItem('userRole');

  if (to.path === '/login') {
    // 如果已经登录，重定向到主页
    if (isLoggedIn) {
      next('/home');
    } else {
      next();
    }
  } else {
    if (!isLoggedIn) {
      next('/login');
    } else if (to.path === '/home' && userRole !== 'superadmin') {
      // 只有超级管理员可以访问管理界面
      next('/login');
    } else {
      next();
    }
  }
};

export default new Router({
  mode: 'history',
  routes: [
    {
      path: '/',
      redirect: '/login'
    },
    {
      path: '/login',
      name: 'Login',
      component: Login
    },
    // src/router/index.js
    {
      path: '/',
      redirect: '/users' // 保持原配置
    },
    {
      path: '/users',
      component: UserList
    },
// ...其他路由
    {
      path: '/home',
      name: 'Home',
      component: Home,
      beforeEnter: requireAuth,
      children: [
        {
          path: 'organizations',
          name: 'Organizations',
          component: OrganizationList
        },
        {
          path: 'schools',
          name: 'Schools',
          component: SchoolList
        },
        {
          path: 'users',
          name: 'Users',
          component: UserList
        }
      ]
    }
  ]
})