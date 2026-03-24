<template>
  <div class="page-container">
    <div class="page-header">
      <h2>用户列表</h2>
      <button @click="openModal()" class="btn-primary">+ 新增用户</button>
    </div>
    
    <div class="table-container">
      <table class="data-table">
        <thead>
          <tr>
            <th>用户姓名</th>
            <th>账户</th>
            <th>用户组织</th>
            <th>用户学校</th>
            <th>身份</th>
            <th>状态</th>
            <th>使用期限</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="user in users" :key="user.id">
            <td>{{ user.name }}</td>
            <td>{{ user.account }}</td>
            <td>{{ user.organizations?.name || '-' }}</td>
            <td>{{ user.schools?.name || '-' }}</td>
            <td>{{ getRoleText(user.role) }}</td>
            <td>
              <span :class="['status', user.status]">{{ getStatusText(user.status) }}</span>
            </td>
            <td>{{ user.expire_date ? formatDate(user.expire_date) : '-' }}</td>
            <td class="actions">
              <button @click="openModal(user)" class="btn-small">编辑</button>
              <button @click="openPasswordModal(user)" class="btn-small btn-warning">修改密码</button>
              <button @click="deleteUser(user.id)" class="btn-small btn-danger">删除</button>
            </td>
          </tr>
          <tr v-if="users.length === 0">
            <td colspan="8" class="empty-text">暂无数据</td>
          </tr>
        </tbody>
      </table>
    </div>
    
    <!-- 新增/编辑弹窗 -->
    <div v-if="showModal" class="modal-overlay" @click.self="closeModal">
      <div class="modal modal-large">
        <h3>{{ editingUser ? '编辑用户' : '新增用户' }}</h3>
        <form @submit.prevent="saveUser">
          <div class="form-row">
            <div class="form-group">
              <label>用户组织</label>
              <select v-model="form.org_id" @change="updateAccountPreview">
                <option :value="null">无</option>
                <option v-for="org in organizations" :key="org.id" :value="org.id">
                  {{ org.name }}
                </option>
              </select>
            </div>
            <div class="form-group">
              <label>用户学校</label>
              <select v-model="form.school_id" @change="updateAccountPreview">
                <option :value="null">无</option>
                <option v-for="school in schools" :key="school.id" :value="school.id">
                  {{ school.name }}
                </option>
              </select>
            </div>
          </div>
          <div class="form-group">
            <label>用户姓名 *</label>
            <input v-model="form.name" type="text" required />
          </div>
          <div class="form-group">
            <label>用户账户 *</label>
            <div class="account-input-wrapper">
              <input
                v-model="form.accountInput"
                type="text"
                placeholder="请输入账号前缀或完整账号（如：user@domain.com）"
                @input="handleAccountInput"
                required
              />
              <span v-if="accountSuffix && !hasCustomSuffix" class="account-suffix">{{ accountSuffix }}</span>
            </div>
            <div class="account-preview" v-if="!editingUser">
              <small>完整账号：{{ fullAccount }}</small>
            </div>
          </div>
          <div class="form-group" v-if="!editingUser">
            <label>密码 *</label>
            <input v-model="form.password" type="password" required />
          </div>
          <div class="form-group">
            <label>用户身份</label>
            <select v-model="form.role">
              <option value="user">普通用户</option>
              <option value="admin">管理员</option>
              <option value="super_admin">超级管理员</option>
            </select>
          </div>
          <div class="form-group">
            <label>状态</label>
            <select v-model="form.status">
              <option value="enabled">启用</option>
              <option value="disabled">禁用</option>
              <option value="expired">设置期限</option>
            </select>
          </div>
          <div v-if="form.status === 'expired'" class="form-group">
            <label>使用期限</label>
            <input v-model="form.expire_date" type="datetime-local" />
          </div>
          <div class="modal-actions">
            <button type="button" @click="closeModal" class="btn-cancel">取消</button>
            <button type="submit" class="btn-primary">保存</button>
          </div>
        </form>
      </div>
    </div>
    
    <!-- 修改密码弹窗 -->
    <div v-if="showPasswordModal" class="modal-overlay" @click.self="closePasswordModal">
      <div class="modal">
        <h3>修改密码</h3>
        <form @submit.prevent="updatePassword">
          <div class="form-group">
            <label>新密码 *</label>
            <input v-model="newPassword" type="password" required />
          </div>
          <div class="modal-actions">
            <button type="button" @click="closePasswordModal" class="btn-cancel">取消</button>
            <button type="submit" class="btn-primary">确认修改</button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script>
import { getUsers, createUser, updateUser, deleteUser, getOrganizations, getSchools } from '../utils/api'

export default {
  name: 'Users',
  data() {
    return {
      users: [],
      organizations: [],
      schools: [],
      showModal: false,
      showPasswordModal: false,
      editingUser: null,
      passwordUserId: null,
      newPassword: '',
      hasCustomSuffix: false,
      form: {
        org_id: null,
        school_id: null,
        name: '',
        accountInput: '',
        password: '',
        role: 'user',
        status: 'enabled',
        expire_date: ''
      }
    }
  },
  computed: {
    accountSuffix() {
      // 优先使用学校的后缀
      if (this.form.school_id) {
        const school = this.schools.find(s => s.id === this.form.school_id)
        if (school) {
          return `@${school.code}${school.region || ''}`
        }
      }
      // 其次使用组织的后缀
      if (this.form.org_id) {
        const org = this.organizations.find(o => o.id === this.form.org_id)
        if (org) {
          return `@${org.code}${org.region || ''}`
        }
      }
      return ''
    },
    fullAccount() {
      if (this.hasCustomSuffix) {
        return this.form.accountInput
      }
      const prefix = this.form.accountInput.split('@')[0]
      return prefix + this.accountSuffix
    }
  },
  async mounted() {
    await this.loadData()
    // 处理从组织/学校页面跳转过来的情况
    if (this.$route.query.orgId) {
      this.openModal()
      this.form.org_id = parseInt(this.$route.query.orgId)
    }
    if (this.$route.query.schoolId) {
      if (!this.showModal) {
        this.openModal()
      }
      this.form.school_id = parseInt(this.$route.query.schoolId)
    }
  },
  methods: {
    async loadData() {
      this.users = await getUsers()
      this.organizations = await getOrganizations()
      this.schools = await getSchools()
    },
    handleAccountInput() {
      // 检测用户是否输入了自定义后缀
      this.hasCustomSuffix = this.form.accountInput.includes('@')
    },
    updateAccountPreview() {
      // 当组织或学校变更时，更新账号预览
      this.$forceUpdate()
    },
    openModal(user = null) {
      this.editingUser = user
      this.hasCustomSuffix = false
      if (user) {
        this.form = {
          org_id: user.org_id,
          school_id: user.school_id,
          name: user.name,
          accountInput: user.account,
          password: '',
          role: user.role,
          status: user.status,
          expire_date: user.expire_date ? this.formatDateTimeLocal(user.expire_date) : ''
        }
        this.hasCustomSuffix = true
      } else {
        this.form = {
          org_id: null,
          school_id: null,
          name: '',
          accountInput: '',
          password: '',
          role: 'user',
          status: 'enabled',
          expire_date: ''
        }
      }
      this.showModal = true
    },
    closeModal() {
      this.showModal = false
      this.editingUser = null
    },
    async saveUser() {
      // 验证必须至少有一个组织或学校
      if (!this.form.org_id && !this.form.school_id) {
        alert('用户必须至少关联一个组织或学校！')
        return
      }
      
      const account = this.fullAccount
      
      // 验证账号格式
      if (!account.includes('@')) {
        alert('账号格式不正确，必须包含@符号！')
        return
      }
      
      const userData = {
        org_id: this.form.org_id,
        school_id: this.form.school_id,
        name: this.form.name,
        account: account,
        role: this.form.role,
        status: this.form.status,
        expire_date: this.form.status === 'expired' ? this.form.expire_date : null
      }
      
      let result
      if (this.editingUser) {
        result = await updateUser(this.editingUser.id, userData)
      } else {
        userData.password = this.form.password
        result = await createUser(userData)
      }
      
      if (result.success) {
        await this.loadData()
        this.closeModal()
        alert(this.editingUser ? '用户更新成功' : '用户创建成功')
      } else {
        alert('操作失败：' + result.message)
      }
    },
    openPasswordModal(user) {
      this.passwordUserId = user.id
      this.newPassword = ''
      this.showPasswordModal = true
    },
    closePasswordModal() {
      this.showPasswordModal = false
      this.passwordUserId = null
    },
    async updatePassword() {
      const result = await updateUser(this.passwordUserId, { password: this.newPassword })
      if (result.success) {
        this.closePasswordModal()
        alert('密码修改成功')
      } else {
        alert('密码修改失败：' + result.message)
      }
    },
    async deleteUser(id) {
      if (confirm('确定要删除该用户吗？')) {
        const result = await deleteUser(id)
        if (result.success) {
          await this.loadData()
          alert('用户删除成功')
        } else {
          alert('删除失败：' + result.message)
        }
      }
    },
    getRoleText(role) {
      const map = {
        super_admin: '超级管理员',
        admin: '管理员',
        user: '普通用户'
      }
      return map[role] || role
    },
    getStatusText(status) {
      const map = {
        enabled: '启用',
        disabled: '禁用',
        expired: '已过期'
      }
      return map[status] || status
    },
    formatDate(dateStr) {
      return new Date(dateStr).toLocaleString('zh-CN')
    },
    formatDateTimeLocal(dateStr) {
      const date = new Date(dateStr)
      const year = date.getFullYear()
      const month = String(date.getMonth() + 1).padStart(2, '0')
      const day = String(date.getDate()).padStart(2, '0')
      const hours = String(date.getHours()).padStart(2, '0')
      const minutes = String(date.getMinutes()).padStart(2, '0')
      return `${year}-${month}-${day}T${hours}:${minutes}`
    }
  }
}
</script>

<style scoped>
.page-container {
  background: white;
  border-radius: 8px;
  padding: 20px;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.page-header h2 {
  font-size: 18px;
  color: #333;
}

.btn-primary {
  padding: 8px 16px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  font-size: 14px;
}

.table-container {
  overflow-x: auto;
}

.data-table {
  width: 100%;
  border-collapse: collapse;
}

.data-table th,
.data-table td {
  padding: 12px;
  text-align: left;
  border-bottom: 1px solid #eee;
}

.data-table th {
  background: #f8f9fa;
  color: #666;
  font-weight: 500;
}

.status {
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 12px;
}

.status.enabled {
  background: #e6f7e6;
  color: #52c41a;
}

.status.disabled {
  background: #fff1f0;
  color: #ff4d4f;
}

.status.expired {
  background: #fff7e6;
  color: #fa8c16;
}

.actions {
  display: flex;
  gap: 8px;
}

.btn-small {
  padding: 4px 8px;
  font-size: 12px;
  border: 1px solid #ddd;
  background: white;
  border-radius: 3px;
  cursor: pointer;
}

.btn-small:hover {
  background: #f8f9fa;
}

.btn-small.btn-warning {
  border-color: #fa8c16;
  color: #fa8c16;
}

.btn-small.btn-danger {
  border-color: #ff4d4f;
  color: #ff4d4f;
}

.empty-text {
  text-align: center;
  color: #999;
  padding: 40px;
}

/* 弹窗样式 */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal {
  background: white;
  padding: 30px;
  border-radius: 8px;
  width: 100%;
  max-width: 500px;
  max-height: 90vh;
  overflow-y: auto;
}

.modal-large {
  max-width: 600px;
}

.modal h3 {
  margin-bottom: 20px;
  color: #333;
}

.form-row {
  display: flex;
  gap: 15px;
}

.form-row .form-group {
  flex: 1;
}

.form-group {
  margin-bottom: 15px;
}

.form-group label {
  display: block;
  margin-bottom: 5px;
  color: #666;
  font-size: 14px;
}

.form-group input,
.form-group select,
.form-group textarea {
  width: 100%;
  padding: 8px 12px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 14px;
}

.form-group input:focus,
.form-group select:focus,
.form-group textarea:focus {
  outline: none;
  border-color: #667eea;
}

.account-input-wrapper {
  position: relative;
  display: flex;
  align-items: center;
}

.account-input-wrapper input {
  flex: 1;
}

.account-suffix {
  position: absolute;
  right: 10px;
  color: #999;
  font-size: 14px;
  pointer-events: none;
  background: white;
  padding: 0 5px;
}

.account-preview {
  margin-top: 5px;
  padding: 5px 10px;
  background: #f8f9fa;
  border-radius: 4px;
}

.account-preview small {
  color: #666;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 20px;
}

.btn-cancel {
  padding: 8px 16px;
  border: 1px solid #ddd;
  background: white;
  border-radius: 5px;
  cursor: pointer;
}
</style>
