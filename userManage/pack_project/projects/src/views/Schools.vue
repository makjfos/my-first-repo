<template>
  <div class="page-container">
    <div class="page-header">
      <h2>学校列表</h2>
      <button @click="openModal()" class="btn-primary">+ 新增学校</button>
    </div>
    
    <div class="table-container">
      <table class="data-table">
        <thead>
          <tr>
            <th>学校名称</th>
            <th>学校码</th>
            <th>上级组织</th>
            <th>区域</th>
            <th>描述</th>
            <th>状态</th>
            <th>使用期限</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="school in schools" :key="school.id">
            <td>{{ school.name }}</td>
            <td>{{ school.code }}</td>
            <td>{{ school.organizations?.name || '-' }}</td>
            <td>{{ school.region || '-' }}</td>
            <td>{{ school.description || '-' }}</td>
            <td>
              <span :class="['status', school.status]">{{ getStatusText(school.status) }}</span>
            </td>
            <td>{{ school.expire_date ? formatDate(school.expire_date) : '-' }}</td>
            <td class="actions">
              <button @click="openModal(school)" class="btn-small">编辑</button>
              <button @click="createUserFromSchool(school)" class="btn-small btn-success">创建用户</button>
              <button @click="deleteSchool(school.id)" class="btn-small btn-danger">删除</button>
            </td>
          </tr>
          <tr v-if="schools.length === 0">
            <td colspan="8" class="empty-text">暂无数据</td>
          </tr>
        </tbody>
      </table>
    </div>
    
    <!-- 新增/编辑弹窗 -->
    <div v-if="showModal" class="modal-overlay" @click.self="closeModal">
      <div class="modal">
        <h3>{{ editingSchool ? '编辑学校' : '新增学校' }}</h3>
        <form @submit.prevent="saveSchool">
          <div class="form-group">
            <label>学校名称 *</label>
            <input v-model="form.name" type="text" required />
          </div>
          <div class="form-group">
            <label>学校码 *</label>
            <input v-model="form.code" type="text" required />
          </div>
          <div class="form-group">
            <label>上级组织</label>
            <select v-model="form.parent_org_id">
              <option :value="null">无</option>
              <option v-for="org in organizations" :key="org.id" :value="org.id">
                {{ org.name }}
              </option>
            </select>
          </div>
          <div class="form-group">
            <label>区域</label>
            <input v-model="form.region" type="text" />
          </div>
          <div class="form-group">
            <label>描述</label>
            <textarea v-model="form.description" rows="3"></textarea>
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
  </div>
</template>

<script>
import { getSchools, createSchool, updateSchool, deleteSchool, getOrganizations } from '../utils/api'

export default {
  name: 'Schools',
  data() {
    return {
      schools: [],
      organizations: [],
      showModal: false,
      editingSchool: null,
      form: {
        name: '',
        code: '',
        parent_org_id: null,
        region: '',
        description: '',
        status: 'enabled',
        expire_date: ''
      }
    }
  },
  async mounted() {
    await this.loadData()
  },
  methods: {
    async loadData() {
      this.schools = await getSchools()
      this.organizations = await getOrganizations()
    },
    openModal(school = null) {
      this.editingSchool = school
      if (school) {
        this.form = {
          name: school.name,
          code: school.code,
          parent_org_id: school.parent_org_id,
          region: school.region || '',
          description: school.description || '',
          status: school.status,
          expire_date: school.expire_date ? this.formatDateTimeLocal(school.expire_date) : ''
        }
      } else {
        this.form = {
          name: '',
          code: '',
          parent_org_id: null,
          region: '',
          description: '',
          status: 'enabled',
          expire_date: ''
        }
      }
      this.showModal = true
    },
    closeModal() {
      this.showModal = false
      this.editingSchool = null
    },
    async saveSchool() {
      let result
      if (this.editingSchool) {
        result = await updateSchool(this.editingSchool.id, this.form)
      } else {
        result = await createSchool(this.form)
      }
      
      if (result.success) {
        await this.loadData()
        this.closeModal()
        alert(this.editingSchool ? '学校更新成功' : '学校创建成功')
      } else {
        alert('操作失败：' + result.message)
      }
    },
    async deleteSchool(id) {
      if (confirm('确定要删除该学校吗？这将同时删除该学校下的所有用户！')) {
        const result = await deleteSchool(id)
        if (result.success) {
          await this.loadData()
          alert('学校删除成功')
        } else {
          alert('删除失败：' + result.message)
        }
      }
    },
    createUserFromSchool(school) {
      this.$router.push({
        path: '/dashboard/users',
        query: { schoolId: school.id }
      })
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

.btn-small.btn-success {
  border-color: #52c41a;
  color: #52c41a;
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

.modal h3 {
  margin-bottom: 20px;
  color: #333;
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
