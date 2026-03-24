<template>
  <div class="user-list">
    <h2>用户列表</h2>
    
    <div class="add-user">
      <h3>添加用户</h3>
      <form @submit.prevent="addUser">
        <div class="form-group">
          <label for="userName">用户姓名:</label>
          <input type="text" id="userName" v-model="newUser.name" required>
        </div>
        
        <div class="form-group">
          <label for="userAccount">账户:</label>
          <div class="account-input">
            <input 
              type="text" 
              id="userAccount" 
              v-model="newUser.account" 
              @input="updateAccountPreview" 
              required
            >
            <span class="account-preview">@{{ accountPreview }}</span>
          </div>
          <div class="account-help">
            账户格式: xxxxxx@xxxx.xx (例如: user123@school.edu)
          </div>
        </div>
        
        <div class="form-group">
          <label>用户组织:</label>
          <select v-model="newUser.organizationId">
            <option value="">不选择</option>
            <option v-for="org in organizations" :key="org.id" :value="org.id">
              {{ org.name }} ({{ org.code }})
            </option>
          </select>
        </div>
        
        <div class="form-group">
          <label>用户学校:</label>
          <select v-model="newUser.schoolId">
            <option value="">不选择</option>
            <option v-for="school in schools" :key="school.id" :value="school.id">
              {{ school.name }} ({{ school.code }})
            </option>
          </select>
        </div>
        
        <div class="form-group">
          <label>状态:</label>
          <select v-model="newUser.status">
            <option value="enabled">启用</option>
            <option value="disabled">禁用</option>
            <option value="limited">使用期限</option>
          </select>
        </div>
        
        <div v-if="newUser.status === 'limited'" class="form-group">
          <label for="expiryDate">使用期限:</label>
          <input type="date" id="expiryDate" v-model="newUser.expiryDate">
        </div>
        
        <div class="form-group">
          <label>身份:</label>
          <select v-model="newUser.role">
            <option value="user">普通用户</option>
            <option value="admin">管理员</option>
            <option value="superadmin">超级管理员</option>
          </select>
        </div>
        
        <button type="submit" class="btn-primary">添加用户</button>
      </form>
    </div>
    
    <div class="users">
      <h3>现有用户</h3>
      <table>
        <thead>
          <tr>
            <th>用户名</th>
            <th>账户</th>
            <th>组织</th>
            <th>学校</th>
            <th>状态</th>
            <th>身份</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="user in users" :key="user.id">
            <td>{{ user.name }}</td>
            <td>{{ user.account }}</td>
            <td>{{ getOrganizationName(user.organizationId) }}</td>
            <td>{{ getSchoolName(user.schoolId) }}</td>
            <td>{{ formatStatus(user.status) }}</td>
            <td>{{ formatRole(user.role) }}</td>
            <td>
              <button @click="changePassword(user)" class="btn-secondary">修改密码</button>
              <button @click="editUser(user)" class="btn-primary">编辑</button>
              <button @click="deleteUser(user.id)" class="btn-danger">删除</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script>
export default {
  data() {
    return {
      users: [],
      organizations: [
        { id: 1, name: '总部', code: 'HQ', region: 'CN' },
        { id: 2, name: '北京分部', code: 'BJ', region: 'BJ' }
      ],
      schools: [
        { id: 1, name: '北京大学', code: 'PKU', region: 'BJ', parentOrganizationId: 2 },
        { id: 2, name: '清华大学', code: 'THU', region: 'BJ', parentOrganizationId: 2 }
      ],
      newUser: {
        name: '',
        account: '',
        organizationId: '',
        schoolId: '',
        status: 'enabled',
        expiryDate: '',
        role: 'user'
      },
      accountPreview: ''
    }
  },
  methods: {
    updateAccountPreview() {
      const account = this.newUser.account;
      
      // 如果输入了@，使用输入的后缀
      if (account.includes('@')) {
        const domain = account.split('@')[1];
        this.accountPreview = domain;
        return;
      }
      
      // 没有输入@，根据组织和学校生成预览
      if (this.newUser.organizationId && this.newUser.schoolId) {
        // 两个都有，优先使用学校
        const school = this.schools.find(s => s.id === this.newUser.schoolId);
        this.accountPreview = `${school.code}.${school.region}`;
      } else if (this.newUser.organizationId) {
        const org = this.organizations.find(o => o.id === this.newUser.organizationId);
        this.accountPreview = `${org.code}.${org.region}`;
      } else if (this.newUser.schoolId) {
        const school = this.schools.find(s => s.id === this.newUser.schoolId);
        this.accountPreview = `${school.code}.${school.region}`;
      } else {
        this.accountPreview = '';
      }
    },
    
    addUser() {
      // 验证用户必须有组织或学校
      if (!this.newUser.organizationId && !this.newUser.schoolId) {
        alert('用户必须有一个组织或学校');
        return;
      }
      
      // 生成唯一ID
      const id = Date.now();
      
      // 生成账户（如果未输入@）
      let account = this.newUser.account;
      if (!account.includes('@')) {
        account = `${this.newUser.name}@${this.accountPreview}`;
      }
      
      this.users.push({
        id,
        name: this.newUser.name,
        account: account,
        organizationId: this.newUser.organizationId,
        schoolId: this.newUser.schoolId,
        status: this.newUser.status,
        expiryDate: this.newUser.expiryDate,
        role: this.newUser.role
      });
      
      // 重置表单
      this.newUser = {
        name: '',
        account: '',
        organizationId: '',
        schoolId: '',
        status: 'enabled',
        expiryDate: '',
        role: 'user'
      };
      this.accountPreview = '';
    },
    
    deleteUser(id) {
      this.users = this.users.filter(user => user.id !== id);
    },
    
    getOrganizationName(orgId) {
      if (!orgId) return '无';
      const org = this.organizations.find(o => o.id === orgId);
      return org ? org.name : '无';
    },
    
    getSchoolName(schoolId) {
      if (!schoolId) return '无';
      const school = this.schools.find(s => s.id === schoolId);
      return school ? school.name : '无';
    },
    
    formatStatus(status) {
      switch(status) {
        case 'enabled': return '启用';
        case 'disabled': return '禁用';
        case 'limited': return '使用期限';
        default: return status;
      }
    },
    
    formatRole(role) {
      switch(role) {
        case 'user': return '普通用户';
        case 'admin': return '管理员';
        case 'superadmin': return '超级管理员';
        default: return role;
      }
    },
    
    changePassword(user) {
      const newPassword = prompt('请输入新密码:');
      if (newPassword && newPassword.length >= 6) {
        // 实际应用中应与后端交互
        alert(`密码已更新为 ${newPassword}`);
      } else {
        alert('密码必须至少6位');
      }
    },
    
    editUser(user) {
      // 将当前用户数据填充到表单
      this.newUser = {
        id: user.id,
        name: user.name,
        account: user.account,
        organizationId: user.organizationId,
        schoolId: user.schoolId,
        status: user.status,
        expiryDate: user.expiryDate,
        role: user.role
      };
      
      // 更新预览
      this.updateAccountPreview();
    }
  }
}
</script>

<style scoped>
.user-list {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
}

.add-user, .users {
  margin-bottom: 30px;
  background: white;
  padding: 25px;
  border-radius: 8px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);
}

h3 {
  margin-top: 0;
  margin-bottom: 20px;
  color: #333;
}

.form-group {
  margin-bottom: 20px;
}

label {
  display: block;
  margin-bottom: 8px;
  font-weight: 500;
  color: #555;
}

input, select {
  width: 100%;
  padding: 12px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 16px;
}

.account-input {
  position: relative;
}

.account-preview {
  position: absolute;
  right: 10px;
  top: 50%;
  transform: translateY(-50%);
  color: #666;
  font-style: italic;
}

.account-help {
  font-size: 12px;
  color: #777;
  margin-top: 5px;
}

table {
  width: 100%;
  border-collapse: collapse;
  margin-top: 20px;
}

table, th, td {
  border: 1px solid #e0e0e0;
}

th, td {
  padding: 12px 15px;
  text-align: left;
}

th {
  background-color: #f5f7fa;
  font-weight: 600;
}

.btn-primary {
  background-color: #0066cc;
  color: white;
  border: none;
  padding: 10px 20px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 16px;
  transition: background-color 0.3s;
}

.btn-primary:hover {
  background-color: #0052a3;
}

.btn-secondary {
  background-color: #4caf50;
  color: white;
  border: none;
  padding: 8px 15px;
  border-radius: 4px;
  margin-right: 5px;
  cursor: pointer;
  font-size: 14px;
}

.btn-secondary:hover {
  background-color: #3d8b40;
}

.btn-danger {
  background-color: #f44336;
  color: white;
  border: none;
  padding: 8px 15px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
}

.btn-danger:hover {
  background-color: #d32f2f;
}
</style>