<template>
  <div class="organizations-container">
    <div class="page-header">
      <h2>组织管理</h2>
      <div class="header-actions">
        <button @click="openCreateModal" class="btn-primary">创建组织</button>
        <button @click="goToUserManagement" class="btn-user-management">用户管理</button>
      </div>
    </div>
    <div class="table-container">
      <table>
        <thead>
          <tr>
            <th>组织名称</th>
            <th>组织码</th>
            <th>区域</th>
            <th>状态</th>
            <th>到期时间</th>
            <th>创建时间</th>
            <th>最后修改时间</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="org in organizations" :key="org.id">
            <td>{{ org.name }}</td>
            <td><span class="code-badge">{{ org.code || '自动生成' }}</span></td>
            <td>
              <span class="region-badge" :class="getRegionClass(org.region)">
                {{ getRegionText(org.region) }}
              </span>
            </td>
            <td>
              <span class="status-badge" :class="org.disabled ? 'disabled' : 'enabled'">
                {{ org.disabled ? '禁用' : '启用' }}
              </span>
            </td>
            <td>{{ formatExpiryDate(org.expiryDate) }}</td>
            <td>{{ formatDate(org.createdAt) }}</td>
            <td>{{ formatDate(org.updatedAt) }}</td>
            <td class="action-cell">
              <button @click="openEditModal(org)" class="btn-edit">编辑</button>
              <button @click="openDeleteConfirm(org)" class="btn-delete">删除</button>
            </td>
          </tr>
        </tbody>
      </table>
      <div v-if="organizations.length === 0" class="empty-state">
        <div class="empty-icon">🏢</div>
        <p>暂无组织数据</p>
        <button @click="openCreateModal" class="btn-primary">创建第一个组织</button>
      </div>
    </div>
    <transition name="modal-fade">
      <div v-if="showModal" class="modal-overlay" @click.self="closeModal">
        <div class="modal-box">
          <div class="modal-header">
            <h3>{{ isEditMode ? '编辑组织' : '创建组织' }}</h3>
            <button class="close-btn" @click="closeModal">&times;</button>
          </div>
          <div class="modal-body">
            <form @submit.prevent="handleSubmit">
              <div class="form-row">
                <div class="form-group full">
                  <label>组织名称 <span class="required">*</span></label>
                  <input type="text" v-model="formData.name" required placeholder="请输入组织名称" @input="handleNameInput" />
                </div>
              </div>
              <div class="form-row">
                <div class="form-group half">
                  <label>组织码 <span class="optional">(选填)</span></label>
                  <input type="text" v-model="formData.code" placeholder="请输入组织码（选填）" />
                </div>
                <div class="form-group half">
                  <label>区域 <span class="required">*</span></label>
                  <select v-model="formData.region" required>
                    <option value="">请选择区域</option>
                    <option value="domestic">国内</option>
                    <option value="hongkong">香港</option>
                    <option value="international">国外</option>
                  </select>
                </div>
              </div>
              <div class="form-row">
                <div class="form-group half">
                  <label>状态 <span class="required">*</span></label>
                  <div class="switch-container">
                    <label class="switch">
                      <input type="checkbox" v-model="formData.disabled" />
                      <span class="slider"></span>
                    </label>
                    <span class="switch-label">
                      {{ formData.disabled ? '禁用' : '启用' }}
                      <span class="switch-hint">
                        {{ formData.disabled ? '组织下所有学校禁止登录' : '组织下学校可正常使用' }}
                      </span>
                    </span>
                  </div>
                </div>
                <div class="form-group half">
                  <label>到期时间 <span class="required">*</span></label>
                  <div class="date-input-group">
                    <input type="date" v-model="formData.expiryDate" :min="minExpiryDate" />
                    <div class="expiry-actions">
                      <button type="button" @click="setNoExpiry" class="btn-clear">设为永久</button>
                    </div>
                  </div>
                  <div class="hint">设置组织使用期限，到期后组织下所有学校将无法登录</div>
                </div>
              </div>
              <div class="form-group">
                <label>描述</label>
                <textarea v-model="formData.description" placeholder="请输入组织描述（选填）" rows="3"></textarea>
              </div>
              <div v-if="isEditMode" class="time-info">
                <div class="info-item">
                  <span class="info-label">创建时间：</span>
                  <span>{{ formatDate(formData.createdAt) }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">最后修改：</span>
                  <span>{{ formatDate(formData.updatedAt) }}</span>
                </div>
              </div>
              <div class="form-footer">
                <div class="required-note">
                  <span class="required">*</span> 带红色星号为必填，不带为选填
                </div>
                <div class="buttons">
                  <button type="button" @click="closeModal" class="btn-cancel">取消</button>
                  <button type="submit" class="btn-confirm">{{ isEditMode ? '保存修改' : '创建组织' }}</button>
                  <button type="button" @click="goToUserManagement" class="btn-user-management">用户管理</button>
                </div>
              </div>
            </form>
          </div>
        </div>
      </div>
    </transition>
    <!-- 删除确认弹窗 -->
    <transition name="modal-fade">
      <div v-if="showDeleteConfirm" class="modal-overlay" @click.self="cancelDelete">
        <div class="modal-box delete-confirm-modal">
          <div class="modal-header">
            <h3>确认删除</h3>
            <button class="close-btn" @click="cancelDelete">&times;</button>
          </div>
          <div class="modal-body delete-body">
            <div class="warning-icon">⚠️</div>
            <p class="confirm-text">确定要删除组织 <strong>"{{ deleteTarget ? deleteTarget.name : '' }}"</strong> 吗？</p>
            <p class="warning-text">此操作将永久删除该组织及其所有关联数据，且不可恢复！</p>
            <div class="buttons">
              <button @click="cancelDelete" class="btn-cancel">取消</button>
              <button @click="confirmDelete" class="btn-delete-confirm">确认删除</button>
            </div>
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>

<script>
import { pinyin } from 'pinyin-pro';

export default {
  data() {
    return {
      organizations: [],
      showModal: false,
      isEditMode: false,
      formData: {
        id: null,
        name: '',
        code: '',
        region: '',
        disabled: false,
        description: '',
        createdAt: new Date(),
        updatedAt: new Date(),
        expiryDate: '' 
      },
      showDeleteConfirm: false,
      deleteTarget: null,
      minExpiryDate: this.getDefaultExpiryDate() 
    };
  },
  mounted() {
    this.loadOrganizations();
    this.$watch('organizations', this.saveOrganizations, { deep: true });
  },
  methods: {
    handleNameInput() {
      const excludeId = this.isEditMode ? this.formData.id : null;
      this.generateCodeFromName(excludeId);
    },
    generateCodeFromName(excludeId = null) {
      const result = pinyin(this.formData.name, { pattern: 'first', toneType: 'none' });
      let code = '';
      for (let i = 0; i < result.length; i++) {
        code += result[i].charAt(0).toUpperCase();
      }
      let counter = 1;
      let uniqueCode = code;
      while (this.organizations.some(org => (excludeId ? org.id !== excludeId : true) && org.code === uniqueCode)) {
        uniqueCode = `${code}${counter++}`;
      }
      this.formData.code = uniqueCode;
    },
    formatDate(dateString) {
      if (!dateString) return '-';
      const date = new Date(dateString);
      return date.toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      }).replace(/\//g, '-').replace(',', ' ');
    },
    formatExpiryDate(expiryDate) {
      if (!expiryDate || expiryDate === '永久') return '永久';
      return this.formatDate(expiryDate);
    },
    getRegionText(region) {
      const map = {
        domestic: '国内',
        hongkong: '香港',
        international: '国外'
      };
      return map[region] || region;
    },
    getRegionClass(region) {
      const map = {
        domestic: 'domestic',
        hongkong: 'hongkong',
        international: 'international'
      };
      return map[region] || '';
    },
    loadOrganizations() {
      const saved = localStorage.getItem('app_organizations');
      this.organizations = saved ? JSON.parse(saved) : this.initDefaultData();
    },
    initDefaultData() {
      return [
        {
          id: 1,
          name: '北美佛罗里达分部',
          code: 'BFLD',
          region: 'international',
          disabled: false,
          description: '北美地区分支机构',
          createdAt: '2024-01-15T10:00:00',
          updatedAt: '2024-03-10T14:30:00',
          expiryDate: '2025-01-01' 
        },
        {
          id: 2,
          name: '东星小学',
          code: 'DXXX',
          region: 'domestic',
          disabled: false,
          description: '基础教育机构',
          createdAt: '2024-02-20T09:15:00',
          updatedAt: '2024-03-12T11:20:00',
          expiryDate: '永久'
        },
        {
          id: 3,
          name: '香港教育联盟',
          code: 'XGJYLM',
          region: 'hongkong',
          disabled: true,
          description: '香港地区教育组织',
          createdAt: '2024-03-05T16:45:00',
          updatedAt: '2024-03-15T08:10:00',
          expiryDate: '2024-12-31'
        }
      ];
    },
    saveOrganizations() {
      try {
        localStorage.setItem('app_organizations', JSON.stringify(this.organizations));
        console.log('组织数据已持久化存储');
      } catch (e) {
        console.error('保存组织数据失败:', e);
      }
    },
    openCreateModal() {
      this.isEditMode = false;
      this.formData = {
        id: Date.now(),
        name: '',
        code: '',
        region: '',
        disabled: false,
        description: '',
        createdAt: new Date(),
        updatedAt: new Date(),
        expiryDate: this.getDefaultExpiryDate() 
      };
      this.showModal = true;
    },
    openEditModal(org) {
      this.isEditMode = true;
      this.formData = {
        id: org.id,
        name: org.name,
        code: org.code || '',
        region: org.region,
        disabled: org.disabled,
        description: org.description || '',
        createdAt: org.createdAt,
        updatedAt: org.updatedAt,
        expiryDate: org.expiryDate === '永久' ? '永久' : org.expiryDate 
      };
      this.showModal = true;
    },
    closeModal() {
      this.showModal = false;
    },
    handleSubmit() {
      if (!this.formData.name.trim()) {
        alert('请填写组织名称');
        return;
      }
      if (!this.formData.region) {
        alert('请选择区域');
        return;
      }
      if (!this.formData.code) {
        const excludeId = this.isEditMode ? this.formData.id : null;
        this.generateCodeFromName(excludeId);
      } else {
        const excludeId = this.isEditMode ? this.formData.id : null;
        if (!this.isCodeUnique(this.formData.code, excludeId)) {
          alert('组织码已存在，请修改');
          return;
        }
      }
      if (this.formData.expiryDate === '永久') {
      } else if (!this.formData.expiryDate || this.formData.expiryDate === '') {
        this.formData.expiryDate = this.getDefaultExpiryDate();
      } else {
        const date = new Date(this.formData.expiryDate);
        if (isNaN(date)) {
          alert('请选择有效的到期日期');
          return;
        }
      }
      const now = new Date();
      if (this.isEditMode) {
        const index = this.organizations.findIndex(o => o.id === this.formData.id);
        if (index !== -1) {
          this.organizations[index] = {
            ...this.organizations[index],
            name: this.formData.name,
            code: this.formData.code,
            region: this.formData.region,
            disabled: this.formData.disabled,
            description: this.formData.description,
            expiryDate: this.formData.expiryDate,
            updatedAt: now
          };
          alert('组织信息更新成功！');
        }
      } else {
        this.formData.id = Date.now();
        this.formData.createdAt = now;
        this.formData.updatedAt = now;
        this.organizations.push({
          id: this.formData.id,
          name: this.formData.name,
          code: this.formData.code,
          region: this.formData.region,
          disabled: this.formData.disabled,
          description: this.formData.description,
          expiryDate: this.formData.expiryDate,
          createdAt: now,
          updatedAt: now
        });
        alert('组织创建成功！');
      }
      this.closeModal();
    },
    isCodeUnique(code, excludeId = null) {
      return !this.organizations.some(org => (excludeId ? org.id !== excludeId : true) && org.code === code);
    },
    openDeleteConfirm(org) {
      this.deleteTarget = JSON.parse(JSON.stringify(org));
      this.showDeleteConfirm = true;
    },
    cancelDelete() {
      this.showDeleteConfirm = false;
      this.deleteTarget = null;
    },
    confirmDelete() {
      if (!this.deleteTarget || !this.deleteTarget.id) return;
      const index = this.organizations.findIndex(o => o.id === this.deleteTarget.id);
      if (index !== -1) {
        const schoolCount = 0; 
        if (schoolCount > 0) {
          alert(`无法删除：该组织下关联了 ${schoolCount} 个学校`);
          this.cancelDelete();
          return;
        }
        this.organizations.splice(index, 1);
        alert(`组织 "${this.deleteTarget.name}" 已成功删除！`);
      }
      this.cancelDelete();
    },
    setNoExpiry() {
      this.formData.expiryDate = '永久';
    },
    getDefaultExpiryDate() {
      const date = new Date();
      date.setFullYear(date.getFullYear() + 1);
      return date.toISOString().split('T')[0];
    },
    goToUserManagement() {
      this.$router.push('/home/users');
    }
  }
};
</script>

<style scoped>
.organizations-container {
  padding: 20px;
  background-color: #f8f9fa;
  min-height: 100vh;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
  padding-bottom: 16px;
  border-bottom: 1px solid #e0e0e0;
}

.page-header h2 {
  font-size: 24px;
  color: #1a237e;
  margin: 0;
  font-weight: 600;
}

.header-actions {
  display: flex;
  gap: 12px;
}

.btn-user-management {
  background: linear-gradient(135deg, #4CAF50, #2E7D32);
  color: white;
  border: none;
  padding: 8px 16px;
  border-radius: 4px;
  font-size: 14px;
  cursor: pointer;
  transition: opacity 0.2s;
  text-decoration: none;
}

.btn-user-management:hover {
  opacity: 0.9;
}

.table-container {
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
  overflow: hidden;
}

table {
  width: 100%;
  border-collapse: collapse;
  min-width: 1000px;
}

thead {
  background-color: #f5f7ff;
  border-bottom: 2px solid #e0e3ff;
}

th {
  padding: 14px 16px;
  text-align: left;
  font-weight: 600;
  color: #3949ab;
  font-size: 14px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

tbody tr {
  border-bottom: 1px solid #f0f0f0;
  transition: background-color 0.2s;
}

tbody tr:hover {
  background-color: #f9f9ff;
}

td {
  padding: 12px 16px;
  color: #424242;
  font-size: 14px;
}

.region-badge {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.region-badge.domestic {
  background-color: #e3f2fd;
  color: #1565c0;
}

.region-badge.hongkong {
  background-color: #fff8e1;
  color: #5d4037;
}

.region-badge.international {
  background-color: #e8f5e9;
  color: #2e7d32;
}

.status-badge {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 500;
}

.status-badge.enabled {
  background-color: #e8f5e9;
  color: #2e7d32;
}

.status-badge.disabled {
  background-color: #ffebee;
  color: #c62828;
}

.action-cell {
  display: flex;
  gap: 8px;
  padding: 8px 16px;
}

.btn-edit,
.btn-manage,
.btn-delete {
  padding: 6px 12px;
  border: none;
  border-radius: 4px;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s;
  font-weight: 500;
}

.btn-edit {
  background-color: #e3f2fd;
  color: #1976d2;
}

.btn-edit:hover {
  background-color: #bbdefb;
}

.btn-delete {
  background-color: #ffebee;
  color: #c62828;
}

.btn-delete:hover {
  background-color: #ffcdd2;
}

.empty-state {
  text-align: center;
  padding: 40px 20px;
  color: #757575;
}

.empty-icon {
  font-size: 48px;
  margin-bottom: 16px;
  opacity: 0.7;
}

.empty-state p {
  font-size: 16px;
  margin: 12px 0;
}

.code-badge {
  background-color: #e3f2fd; 
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 13px;
  font-weight: 500;
  color: #1565c0;
}

.table-container table tbody td:nth-child(7) {
  background-color: #e3f2fd;
}

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 20px;
}

.modal-box {
  background: white;
  border-radius: 12px;
  width: 100%;
  max-width: 600px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.25);
  max-height: 90vh;
  overflow-y: auto;
}

.modal-header {
  padding: 20px 24px;
  border-bottom: 1px solid #f0f0f0;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.modal-header h3 {
  margin: 0;
  font-size: 20px;
  color: #1a237e;
  font-weight: 600;
}

.close-btn {
  background: none;
  border: none;
  font-size: 28px;
  color: #757575;
  cursor: pointer;
  line-height: 1;
  padding: 0;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  transition: background-color 0.2s;
}

.close-btn:hover {
  background-color: #f5f5f5;
  color: #424242;
}

.modal-body {
  padding: 24px;
}

.form-row {
  display: flex;
  margin-bottom: 16px;
  gap: 16px;
}

.form-group {
  flex: 1;
}

.form-group.half {
  flex: 0 0 calc(50% - 8px);
}

.form-group.full {
  flex: 1 1 100%;
}

.form-group label {
  display: block;
  margin-bottom: 6px;
  font-weight: 500;
  color: #424242;
  font-size: 14px;
}

.required {
  color: #e53935;
  margin-left: 2px;
}

.optional {
  color: #757575;
  margin-left: 4px;
  font-size: 12px;
}

.form-group input,
.form-group select,
.form-group textarea {
  width: 100%;
  padding: 10px 14px;
  border: 1px solid #ddd;
  border-radius: 6px;
  font-size: 14px;
  transition: border-color 0.2s;
  box-sizing: border-box;
}

.form-group input:focus,
.form-group select:focus,
.form-group textarea:focus {
  outline: none;
  border-color: #3949ab;
  box-shadow: 0 0 0 3px rgba(57, 73, 171, 0.15);
}

.error-message {
  color: #e53935;
  font-size: 13px;
  margin-top: 4px;
  display: block;
}

.hint {
  font-size: 12px;
  color: #666;
  margin-top: 4px;
  line-height: 1.4;
}

.org-inherited {
  color: #1976d2;
  font-weight: 500;
}

.form-footer {
  margin-top: 24px;
  padding-top: 20px;
  border-top: 1px solid #f0f0f0;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.required-note {
  font-size: 13px;
  color: #757575;
}

.buttons {
  display: flex;
  gap: 12px;
}

.btn-cancel,
.btn-confirm,
.btn-clear,
.btn-primary,
.btn-secondary {
  padding: 10px 20px;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-cancel {
  background-color: #f5f5f5;
  color: #424242;
}

.btn-cancel:hover {
  background-color: #e0e0e0;
}

.btn-confirm,
.btn-primary {
  background-color: #3949ab;
  color: white;
}

.btn-confirm:hover,
.btn-primary:hover {
  background-color: #283593;
}

.btn-secondary {
  background-color: #e0e0e0;
  color: #212121;
}

.btn-secondary:hover {
  background-color: #bdbdbd;
}

.btn-clear {
  background-color: #fff;
  color: #546e7a;
  border: 1px solid #ddd;
  padding: 8px 16px;
  font-size: 13px;
}

.btn-clear:hover {
  background-color: #f5f5f5;
  border-color: #ccc;
  cursor: pointer;
}

.switch-container {
  display: flex;
  align-items: center;
  gap: 10px;
}

.switch {
  position: relative;
  display: inline-block;
  width: 48px;
  height: 26px;
}

.switch input {
  opacity: 0;
  width: 0;
  height: 0;
}

.slider {
  position: absolute;
  cursor: pointer;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: #f5f5f5;
  transition: .4s;
  border-radius: 34px;
}

.slider:before {
  position: absolute;
  content: "";
  height: 20px;
  width: 20px;
  left: 3px;
  bottom: 3px;
  background-color: white;
  transition: .4s;
  border-radius: 50%;
  box-shadow: 0 2px 4px rgba(0,0,0,0.2);
}

input:checked + .slider {
  background-color: #4caf50;
}

input:checked + .slider:before {
  transform: translateX(22px);
}

.switch-label {
  font-size: 14px;
  color: #424242;
}

.switch-hint {
  display: block;
  font-size: 12px;
  color: #757575;
  margin-top: 2px;
}

.time-info {
  background-color: #f8f9fa;
  border-radius: 8px;
  padding: 12px 16px;
  margin-top: 16px;
  font-size: 13px;
}

.info-item {
  display: flex;
  margin-bottom: 4px;
}

.info-label {
  color: #757575;
  min-width: 90px;
}

.date-input-group {
  position: relative;
}

.expiry-actions {
  margin-top: 4px;
  display: flex;
  justify-content: flex-end;
}

.btn-clear {
  position: relative;
  padding: 6px 12px;
  font-size: 12px;
  background: none;
  border: 1px solid #ddd;
  border-radius: 4px;
  color: #424242;
}

.btn-clear:hover {
  background-color: #f5f5f5;
  border-color: #ccc;
  cursor: pointer;
}

.delete-confirm-modal {
  max-width: 450px;
}

.delete-body {
  text-align: center;
  padding: 30px 20px;
}

.warning-icon {
  font-size: 48px;
  margin-bottom: 16px;
}

.confirm-text {
  font-size: 18px;
  margin: 12px 0;
  color: #212121;
  font-weight: 500;
}

.warning-text {
  color: #e53935;
  font-weight: 500;
  margin: 8px 0 24px;
  line-height: 1.5;
}

.btn-delete-confirm {
  background-color: #e53935;
  color: white;
  padding: 10px 24px;
}

.btn-delete-confirm:hover {
  background-color: #c62828;
}

.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.3s ease;
}

.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}

@media (max-width: 768px) {
  .form-row {
    flex-direction: column;
    gap: 0;
  }

  .form-group.half {
    flex: 1 1 100%;
  }

  .modal-box {
    margin: 10px;
    max-width: calc(100% - 20px);
  }

  .table-container {
    overflow-x: auto;
  }
}
</style>