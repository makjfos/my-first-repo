import Vue from 'vue'
import Router from 'vue-router'
import Login from '@/components/login/Login.vue'
import Home from '@/views/Home.vue'
import OrganizationList from '@/components/organization/OrganizationList.vue'
import SchoolList from '@/components/school/SchoolList.vue'
import UserList from '@/components/user/UserList.vue'

Vue.use(Router)

const requireAuth = (to, from, next) => {
  const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
  const userRole = localStorage.getItem('userRole');

  if (to.path === '/login') {
    if (isLoggedIn) {
      next('/home');
    } else {
      next();
    }
  } else {
    if (!isLoggedIn) {
      next('/login');
    } else if (to.path === '/home' && userRole !== 'superadmin') {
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
    {
      path: '/',
      redirect: '/users' 
    },
    {
      path: '/users',
      component: UserList
    },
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