<template>
  <div class="schools-container">
    <div class="page-header">
      <h2>学校管理</h2>
      <div class="header-actions">
        <button @click="openCreateModal" class="btn-primary">创建学校</button>
        <button @click="navigateToUserManagement" class="btn-user-management">用户管理</button>
      </div>
    </div>
    <div class="table-container">
      <table>
        <thead>
          <tr>
            <th>学校名称</th>
            <th>学校码</th>
            <th>所属组织</th>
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
          <tr v-for="school in schools" :key="school.id">
            <td>{{ school.name }}</td>
            <td><code class="school-code">{{ school.schoolCode || '—' }}</code></td>
            <td>{{getOrgNameById(school.organizationId) || '未关联' }}</td>
            <td>
              <span v-if="school.organizationId" class="org-code-badge">{{ school.organizationCode || getOrgCodePreview(school.organizationId) }}</span>
              <span v-else class="empty-text">-</span>
            </td>
            <td>
              <span class="region-badge" :class="getRegionClass(school.region)">
                {{ getRegionText(school.region) }}
              </span>
            </td>
            <td>
              <span class="status-badge" :class="school.disabled ? 'disabled' : 'enabled'">
                {{ school.disabled ? '禁用' : '启用' }}
              </span>
            </td>
            <td>{{ school.expiryDate ? formatDate(school.expiryDate) : '永久有效' }}</td>
            <td>{{ formatDate(school.createdAt) }}</td>
            <td class="last-modified">{{formatDate(school.updatedAt) }}</td>
            <td class="action-cell">
              <button @click="openEditModal(school)" class="btn-edit">编辑</button>
              <button @click="openDeleteConfirm(school)" class="btn-delete">删除</button>
            </td>
          </tr>
        </tbody>
      </table>
      <div v-if="schools.length === 0" class="empty-state">
        <div class="empty-icon">🏫</div>
        <p>暂无学校数据</p>
        <button @click="openCreateModal" class="btn-primary">创建第一个学校</button>
      </div>
    </div>
    <transition name="modal-fade">
      <div v-if="showModal" class="modal-overlay" @click.self="closeModal">
        <div class="modal-box">
          <div class="modal-header">
            <h3>{{ isEditMode ? '编辑学校' : '创建学校' }}</h3>
            <button class="close-btn" @click="closeModal">&times;</button>
          </div>
          <div class="modal-body">
            <form @submit.prevent="handleSubmit">
              <div class="form-row">
                <div class="form-group full">
                  <label>所属组织（可选）</label>
                  <div class="org-select-container">
                    <select v-model="formData.organizationId" @change="handleOrgChange">
                      <option value="">不关联组织</option>
                      <option v-for="org in organizations" :key="org.id" :value="org.id">
                        {{ org.name }} ({{ org.code || getOrgCodePreview(org.id) || '—' }})
                      </option>
                    </select>
                    <div v-if="orgHintVisible" class="org-selected-hint">
                      <span class="hint-icon">ℹ️</span>
                      <span>关联后将继承组织的区域设置和权限策略</span>
                    </div>
                  </div>
                </div>
              </div>
              <div class="form-row">
                <div class="form-group half">
                  <label>学校名称 <span class="required">*</span></label>
                  <input type="text" v-model="formData.name" required placeholder="请输入学校名称" @input="autoGenerateSchoolCodePreview" />
                </div>
                <div class="form-group half">
                  <label>学校码（不填自动生成）</label>
                  <div class="code-input-group">
                    <input type="text" v-model="formData.schoolCode" placeholder="留空将自动生成" @input="handleSchoolCodeInput" :class="{ 'error': schoolCodeError }" />
                    <div v-if="schoolCodePreview" class="code-preview">预览: <strong>{{ schoolCodePreview }}</strong></div>
                  </div>
                  <div v-if="schoolCodeError" class="error-message">{{ schoolCodeError }}</div>
                </div>
              </div>
              <div v-if="formData.organizationId" class="form-row">
                <div class="form-group full">
                  <label>关联组织码（自动显示）</label>
                  <div class="org-code-display">
                    <span class="code-value">{{ formData.organizationCode || getOrgCodePreview(formData.organizationId) }}</span>
                    <span class="code-hint">注：组织码由所属组织配置决定，此处仅作显示</span>
                  </div>
                </div>
              </div>
              <div class="form-row">
                <div class="form-group half">
                  <label>区域 <span class="required">*</span></label>
                  <select v-model="formData.region" required :disabled="!!formData.organizationId">
                    <option value="">请选择区域</option>
                    <option value="domestic">国内</option>
                    <option value="hongkong">香港</option>
                    <option value="international">国外</option>
                  </select>
                  <div v-if="formData.organizationId" class="hint org-inherited">
                    已继承关联组织的区域设置
                  </div>
                </div>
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
                        {{ formData.disabled ? '学校下用户禁止登录' : '学校下用户可正常使用' }}
                      </span>
                    </span>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label>到期时间 <span class="required">*</span></label>
                <div class="date-input-group">
                  <input type="date" v-model="formData.expiryDate" min="2024-01-01" />
                  <button type="button" @click="setNoExpiry" class="btn-clear">设为永久</button>
                </div>
                <div class="hint">设置学校使用期限，到期后用户将无法登录</div>
              </div>
              <div class="form-group">
                <label>描述</label>
                <textarea v-model="formData.description" placeholder="请输入学校描述（选填）" rows="3"></textarea>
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
                <div class="form-buttons">
                  <button type="button" @click="closeModal" class="btn-cancel">取消</button>
                  <button type="submit" class="btn-confirm">{{ isEditMode ? '保存修改' : '创建学校' }}</button>
                </div>
              </div>
            </form>
          </div>
        </div>
      </div>
    </transition>
    <transition name="modal-fade">
      <div v-if="showDeleteConfirm" class="modal-overlay" @click.self="cancelDelete">
        <div class="modal-box delete-confirm-modal">
          <div class="modal-header">
            <h3>确认删除</h3>
            <button class="close-btn" @click="cancelDelete">&times;</button>
          </div>
          <div class="modal-body delete-body">
            <div class="warning-icon">⚠️</div>
            <p class="confirm-text">确定要删除学校 <strong>"{{ deleteTarget ? deleteTarget.name : '' }}"</strong> 吗？</p>
            <p class="warning-text">此操作将永久删除该学校及其所有关联数据，且不可恢复！</p>
            <div class="delete-buttons">
              <button @click="cancelDelete" class="btn-cancel-secondary">取消</button>
              <button @click="confirmDelete" class="btn-delete-final">确认删除</button>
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
      schools: [],
      organizations: [],
      showModal: false,
      isEditMode: false,
      formData: {
        id: null,
        name: '',
        schoolCode: '',
        organizationId: '',
        organizationCode: '',
        region: '',
        disabled: false,
        expiryDate: this.getDefaultExpiryDate(),
        description: '',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      schoolCodePreview: '',
      schoolCodeError: '',
      showDeleteConfirm: false,
      deleteTarget: null,
      orgHintVisible: false,
      orgHintTimeout: null
    };
  },
  mounted() {
    this.loadSchools();
    this.loadOrganizations();
    this.$watch('schools', this.saveSchools, { deep: true });
  },
  methods: {
    generateSchoolCodePreview(name) {
      if (!name || typeof name !== 'string') return 'SCH';
      const result = pinyin(name, { pattern: 'first', toneType: 'none' });
      let code = '';
      for (let i = 0; i < result.length; i++) {
        code += result[i].charAt(0).toUpperCase();
      }
      return code;
    },
    generateFinalSchoolCode(name, currentId = null) {
      const baseCode = this.generateSchoolCodePreview(name);
      return this.ensureUniqueSchoolCode(baseCode, currentId);
    },
    ensureUniqueSchoolCode(baseCode, currentId = null) {
      let uniqueCode = baseCode;
      let counter = 1;
      while (this.schools.some(school => {
        if (currentId && school.id === currentId) return false;
        return school.schoolCode && school.schoolCode.toUpperCase() === uniqueCode.toUpperCase();
      })) {
        uniqueCode = baseCode + counter;
        counter++;
        if (counter > 100) {
          uniqueCode = baseCode + Date.now().toString().slice(-4);
          break;
        }
      }
      return uniqueCode;
    },
    validateSchoolCode() {
      const code = this.formData.schoolCode.trim();
      if (!code) {
        this.schoolCodeError = '';
        return true;
      }
      if (!/^[a-zA-Z0-9_]+$/.test(code)) {
        this.schoolCodeError = '学校码只能包含字母、数字和下划线';
        return false;
      }
      const isDuplicate = this.schools.some(school => {
        if (this.isEditMode && school.id === this.formData.id) return false;
        return school.schoolCode && school.schoolCode.toUpperCase() === code.toUpperCase();
      });
      if (isDuplicate) {
        this.schoolCodeError = '学校码已存在，请修改或留空自动生成';
        return false;
      }
      this.schoolCodeError = '';
      return true;
    },
    autoGenerateSchoolCodePreview() {
      if (!this.formData.schoolCode.trim() && this.formData.name.trim()) {
        this.schoolCodePreview = this.generateSchoolCodePreview(this.formData.name);
      } else {
        this.schoolCodePreview = '';
      }
      this.clearSchoolCodeError();
    },
    handleSchoolCodeInput() {
      this.schoolCodePreview = '';
      this.clearSchoolCodeError();
    },
    getDefaultExpiryDate() {
      const date = new Date();
      date.setFullYear(date.getFullYear() + 1);
      return date.toISOString().split('T')[0];
    },
    loadOrganizations() {
      const saved = localStorage.getItem('app_organizations');
      this.organizations = saved ? JSON.parse(saved) : [];
    },
    getOrgNameById(orgId) {
      if (!orgId) return '';
      const org = this.organizations.find(o => o.id === orgId);
      return org ? org.name : '未知组织';
    },
    getOrgCodeById(orgId) {
      if (!orgId) return '';
      const org = this.organizations.find(o => o.id === orgId);
      return org ? (org.code || this.getOrgCodePreview(orgId)) : '';
    },
    getOrgCodePreview(orgId) {
      if (!orgId) return '';
      const org = this.organizations.find(o => o.id === orgId);
      if (!org || !org.name) return '';
      return this.generateSchoolCodePreview(org.name);
    },
    handleOrgChange() {
      if (this.formData.organizationId) {
        const org = this.organizations.find(o => o.id === this.formData.organizationId);
        if (org) {
          this.formData.region = org.region;
        }
        this.orgHintVisible = true;
        if (this.orgHintTimeout) {
          clearTimeout(this.orgHintTimeout);
        }
        this.orgHintTimeout = setTimeout(() => {
          this.orgHintVisible = false;
        }, 3000);
      } else {
        this.formData.region = '';
      }
      this.clearSchoolCodeError();
      this.autoGenerateSchoolCodePreview(); 
    },
    setNoExpiry() {
      this.formData.expiryDate = '';
      this.clearSchoolCodeError();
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
    loadSchools() {
      const saved = localStorage.getItem('app_schools');
      this.schools = saved ? JSON.parse(saved) : this.initDefaultData();
    },
    initDefaultData() {
      if (this.organizations.length === 0) {
        console.warn('组织数据为空，无法初始化关联学校');
        return [];
      }
      const beijingOrg = this.organizations.find(o => o.name.includes('北京'));
      const hongkongOrg = this.organizations.find(o => o.name.includes('香港'));
      const qhdxCode = this.generateFinalSchoolCode('清华大学');
      const xgdxCode = this.generateFinalSchoolCode('香港大学');
      const hefdxCode = this.generateFinalSchoolCode('哈佛大学');
      
      return [
        {
          id: 1,
          name: '清华大学',
          schoolCode: qhdxCode,
          organizationId: beijingOrg ? beijingOrg.id : '',
          organizationCode: beijingOrg ? this.getOrgCodeById(beijingOrg.id) : '',
          region: 'domestic',
          disabled: false,
          expiryDate: '2028-12-31',
          description: '中国顶尖学府',
          createdAt: '2024-01-20T08:30:00',
          updatedAt: '2024-03-15T10:20:00'
        },
        {
          id: 2,
          name: '香港大学',
          schoolCode: xgdxCode,
          organizationId: hongkongOrg ? hongkongOrg.id : '',
          organizationCode: hongkongOrg ? this.getOrgCodeById(hongkongOrg.id) : '',
          region: 'hongkong',
          disabled: false,
          expiryDate: '',
          description: '香港著名高校',
          createdAt: '2024-02-25T14:15:00',
          updatedAt: '2024-02-25T14:15:00'
        },
        {
          id: 3,
          name: '哈佛大学',
          schoolCode: hefdxCode,
          organizationId: '',
          organizationCode: '',
          region: 'international',
          disabled: true,
          expiryDate: '2025-08-31',
          description: '美国常春藤盟校',
          createdAt: '2024-03-10T09:45:00',
          updatedAt: '2024-03-18T16:30:00'
        }
      ];
    },
    saveSchools() {
      try {
        localStorage.setItem('app_schools', JSON.stringify(this.schools));
        console.log('学校数据已持久化存储');
      } catch (e) {
        console.error('保存学校数据失败:', e);
      }
    },
    clearSchoolCodeError() {
      this.schoolCodeError = '';
    },
    openCreateModal() {
      this.isEditMode = false;
      this.schoolCodePreview = '';
      this.schoolCodeError = '';
      this.orgHintVisible = false;
      if (this.orgHintTimeout) {
        clearTimeout(this.orgHintTimeout);
      }
      this.formData = {
        id: Date.now(),
        name: '',
        schoolCode: '',
        organizationId: '',
        organizationCode: '',
        region: '',
        disabled: false,
        expiryDate: this.getDefaultExpiryDate(),
        description: '',
        createdAt: new Date(),
        updatedAt: new Date()
      };
      this.showModal = true;
    },
    openEditModal(school) {
      this.isEditMode = true;
      this.schoolCodePreview = '';
      this.schoolCodeError = '';
      this.formData = {
        id: school.id,
        name: school.name,
        schoolCode: school.schoolCode,
        organizationId: school.organizationId,
        organizationCode: '',
        region: school.region,
        disabled: school.disabled,
        expiryDate: school.expiryDate ? school.expiryDate.split('T')[0] : '',
        description: school.description || '',
        createdAt: school.createdAt,
        updatedAt: school.updatedAt
      };
      if (this.formData.organizationId && !this.getOrgNameById(this.formData.organizationId)) {
        this.formData.organizationId = '';
      }
      if (!this.formData.schoolCode) {
        this.schoolCodePreview = this.generateSchoolCodePreview(this.formData.name);
      }
      this.showModal = true;
    },
    closeModal() {
      this.showModal = false;
      this.clearSchoolCodeError();
      if (this.orgHintTimeout) {
        clearTimeout(this.orgHintTimeout);
        this.orgHintTimeout = null;
      }
    },
    handleSubmit() {
      if (!this.formData.name.trim()) {
        alert('请填写学校名称');
        return;
      }
      if (!this.formData.region) {
        alert('请选择区域（若关联组织则自动继承）');
        return;
      }
      if (this.formData.expiryDate === null || this.formData.expiryDate === undefined) {
        alert('请设置到期时间或选择"设为永久"');
        return;
      }
      let schoolCode = this.formData.schoolCode.trim();
      if (!schoolCode) {
        schoolCode = this.generateFinalSchoolCode(this.formData.name, this.isEditMode ? this.formData.id : null);
      }
      schoolCode = schoolCode.replace(/[^a-zA-Z0-9_]/g, '');
      this.formData.schoolCode = schoolCode;
      if (!this.validateSchoolCode()) {
        return;
      }
      if (this.formData.organizationId) {
        const org = this.organizations.find(o => o.id === this.formData.organizationId);
        if (!org) {
          this.formData.organizationId = '';
        }
      }
      const now = new Date();
      if (this.isEditMode) {
        this.formData.updatedAt = now;
        const index = this.schools.findIndex(s => s.id === this.formData.id);
        if (index !== -1) {
          this.schools[index] = {
            ...this.schools[index],
            name: this.formData.name,
            schoolCode: this.formData.schoolCode,
            organizationId: this.formData.organizationId,
            region: this.formData.region,
            disabled: this.formData.disabled,
            expiryDate: this.formData.expiryDate,
            description: this.formData.description,
            updatedAt: now
          };
          alert('学校信息更新成功！');
        }
      } else {
        this.formData.id = Date.now();
        this.formData.createdAt = now;
        this.formData.updatedAt = now;
        this.schools.push({
          id: this.formData.id,
          name: this.formData.name,
          schoolCode: this.formData.schoolCode,
          organizationId: this.formData.organizationId,
          organizationCode: '',
          region: this.formData.region,
          disabled: this.formData.disabled,
          expiryDate: this.formData.expiryDate,
          description: this.formData.description,
          createdAt: now,
          updatedAt: now
        });
        alert('学校创建成功！');
      }
      this.closeModal();
    },
    navigateToUserManagement() {
      this.$router.push('/home/users');
    },
    openDeleteConfirm(school) {
      this.deleteTarget = JSON.parse(JSON.stringify(school));
      this.showDeleteConfirm = true;
    },
    cancelDelete() {
      this.showDeleteConfirm = false;
      this.deleteTarget = null;
    },
    confirmDelete() {
      if (!this.deleteTarget || !this.deleteTarget.id) return;
      const index = this.schools.findIndex(s => s.id === this.deleteTarget.id);
      if (index !== -1) {
        this.schools.splice(index, 1);
        alert(`学校 "${this.deleteTarget.name}" 已成功删除！`);
      }
      this.cancelDelete();
    }
  }
};
</script>

<style scoped>
.schools-container {
  padding: 20px;
  background-color: #f8f9fa;
  min-height: 100vh;
  font-family: 'Segoe UI', 'Microsoft YaHei', Arial, sans-serif;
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

.last-modified {
  font-weight: 500;
  color: #1976d2;
  background-color: #e3f2fd;
  border-radius: 4px;
  padding: 2px 6px;
}

.school-code {
  background-color: #e8f5e9;
  padding: 2px 6px;
  border-radius: 4px;
  font-family: 'Courier New', monospace;
  font-weight: 600;
  color: #2e7d32;
}

.org-code-badge {
  background-color: #e3f2fd;
  padding: 2px 8px;
  border-radius: 4px;
  font-family: 'Courier New', monospace;
  font-weight: 600;
  color: #0d47a1;
  display: inline-block;
}

.empty-text {
  color: #999;
}

.org-select-container {
  position: relative;
}

.org-selected-hint {
  position: absolute;
  top: 100%;
  left: 0;
  margin-top: 6px;
  background: #e3f2fd;
  border-left: 3px solid #2196f3;
  padding: 6px 10px;
  border-radius: 0 4px 4px 0;
  font-size: 13px;
  color: #0d47a1;
  display: flex;
  align-items: center;
  gap: 6px;
  animation: fadeInOut 3s forwards;
}

@keyframes fadeInOut {
  0% { opacity: 0; transform: translateY(-10px); }
  10% { opacity: 1; transform: translateY(0); }
  90% { opacity: 1; transform: translateY(0); }
  100% { opacity: 0; transform: translateY(-10px); }
}

.org-inherited {
  color: #1976d2;
  font-weight: 500;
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

.btn-primary {
  background: linear-gradient(to bottom, #3949ab, #283593);
  color: white;
  border: none;
  padding: 10px 24px;
  border-radius: 6px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s;
  box-shadow: 0 2px 4px rgba(57, 73, 171, 0.3);
  font-weight: 500;
}

.btn-primary:hover {
  background: linear-gradient(to bottom, #283593, #1a237e);
  transform: translateY(-2px);
  box-shadow: 0 4px 8px rgba(57, 73, 171, 0.4);
}

.btn-user-management {
  background: linear-gradient(to bottom, #4CAF50, #2E7D32);
  color: white;
  border: none;
  padding: 10px 24px;
  border-radius: 6px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s;
  box-shadow: 0 2px 4px rgba(76, 175, 80, 0.3);
  font-weight: 500;
}

.btn-user-management:hover {
  background: linear-gradient(to bottom, #2E7D32, #1B5E20);
  transform: translateY(-2px);
  box-shadow: 0 4px 8px rgba(76, 175, 80, 0.4);
}

.btn-confirm {
  background: linear-gradient(to bottom, #4CAF50, #2E7D32);
  color: white;
  border: none;
  padding: 10px 24px;
  border-radius: 6px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s;
  box-shadow: 0 2px 4px rgba(76, 175, 80, 0.3);
  font-weight: 500;
}

.btn-confirm:hover {
  background: linear-gradient(to bottom, #2E7D32, #1B5E20);
  transform: translateY(-2px);
  box-shadow: 0 4px 8px rgba(76, 175, 80, 0.4);
}

.btn-cancel {
  background: linear-gradient(to bottom, #2196F3, #0D47A1);
  color: white;
  border: none;
  padding: 10px 24px;
  border-radius: 6px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s;
  box-shadow: 0 2px 4px rgba(33, 150, 243, 0.3);
  font-weight: 500;
}

.btn-cancel:hover {
  background: linear-gradient(to bottom, #0D47A1, #012A4A);
  transform: translateY(-2px);
  box-shadow: 0 4px 8px rgba(33, 150, 243, 0.4);
}

.btn-edit {
  background-color: #e3f2fd;
  color: #1976d2;
  border: none;
  padding: 6px 12px;
  border-radius: 4px;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-edit:hover {
  background-color: #bbdefb;
}

.btn-delete {
  background-color: #e53935;
  color: white;
  border: none;
  padding: 6px 12px;
  border-radius: 4px;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-delete:hover {
  background-color: #c62828;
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
</style>