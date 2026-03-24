<template>
  <div class="schools-container">
    <div class="page-header">
      <h2>学校管理</h2>
      <div class="header-actions">
        <button @click="openCreateModal" class="btn-primary">创建学校</button>
        <button @click="navigateToUserManagement" class="btn-secondary">用户管理</button>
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
            <td>{{ getOrgNameById(school.organizationId) || '未关联' }}</td>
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
            <td class="last-modified">{{ formatDate(school.updatedAt) }}</td>
            <td class="action-cell">
              <button @click="openEditModal(school)" class="btn-edit">编辑</button>
              <button @click="manageUsers(school)" class="btn-manage">管理用户</button>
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

    <!-- 创建/编辑学校弹窗 -->
    <transition name="modal-fade">
      <div v-if="showModal" class="modal-overlay" @click.self="closeModal">
        <div class="modal-box">
          <div class="modal-header">
            <h3>{{ isEditMode ? '编辑学校' : '创建学校' }}</h3>
            <button class="close-btn" @click="closeModal">&times;</button>
          </div>
          <div class="modal-body">
            <form @submit.prevent="handleSubmit">
              <!-- 组织关联区域 -->
              <div class="form-row">
                <div class="form-group full">
                  <label>所属组织（可选）</label>
                  <div class="org-select-container">
                    <select v-model="formData.organizationId" @change="handleOrgChange">
                      <option value="">不关联组织</option>
                      <option 
                        v-for="org in organizations" 
                        :key="org.id" 
                        :value="org.id">
                        {{ org.name }} ({{ org.code || getOrgCodePreview(org.id) || '—' }})
                      </option>
                    </select>
                    <div v-if="formData.organizationId" class="org-selected-hint">
                      <span class="hint-icon">ℹ️</span>
                      <span>关联后将继承组织的区域设置和权限策略</span>
                    </div>
                  </div>
                </div>
              </div>
              
              <div class="form-row">
                <div class="form-group half">
                  <label>
                    学校名称 <span class="required">*</span>
                  </label>
                  <input 
                    type="text" 
                    v-model="formData.name" 
                    required
                    placeholder="请输入学校名称"
                    @input="autoGenerateSchoolCodePreview"
                  >
                </div>
                <div class="form-group half">
                  <label>学校码（不填自动生成）</label>
                  <div class="code-input-group">
                    <input 
                      type="text" 
                      v-model="formData.schoolCode" 
                      placeholder="留空将自动生成"
                      @input="handleSchoolCodeInput"
                      :class="{ 'error': schoolCodeError }"
                    >
                    <div v-if="schoolCodePreview" class="code-preview">
                      预览: <strong>{{ schoolCodePreview }}</strong>
                    </div>
                  </div>
                  <div v-if="schoolCodeError" class="error-message">{{ schoolCodeError }}</div>
                  <div class="hint">留空将自动生成（取名称拼音首字母），填写则使用自定义值</div>
                </div>
              </div>
              
              <!-- 组织码显示区域（优化为可选项） -->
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
                  <label>
                    区域 <span class="required">*</span>
                  </label>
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
                  <label>
                    状态 <span class="required">*</span>
                  </label>
                  <div class="switch-container">
                    <label class="switch">
                      <input type="checkbox" v-model="formData.disabled">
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
                <label>
                  到期时间 <span class="required">*</span>
                </label>
                <div class="date-input-group">
                  <input 
                    type="date" 
                    v-model="formData.expiryDate"
                    min="2024-01-01"
                  >
                  <button type="button" @click="setNoExpiry" class="btn-clear">设为永久</button>
                </div>
                <div class="hint">设置学校使用期限，到期后用户将无法登录</div>
              </div>
              
              <div class="form-group">
                <label>描述</label>
                <textarea 
                  v-model="formData.description" 
                  placeholder="请输入学校描述（选填）"
                  rows="3"
                ></textarea>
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
                  <button type="submit" class="btn-confirm">{{ isEditMode ? '保存修改' : '创建学校' }}</button>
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
            <p class="confirm-text">确定要删除学校 <strong>"{{ deleteTarget ? deleteTarget.name : '' }}"</strong> 吗？</p>
            <p class="warning-text">此操作将永久删除该学校及其所有关联数据，且不可恢复！</p>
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
// 汉字拼音首字母映射表（精简常用字，满足示例需求）
const PINYIN_MAP = {
  ' ': '', '　': '', '\n': '', '\r': '', '\t': '',
  // 常见学校/组织用字（按拼音首字母分组）
  '阿': 'A', '埃': 'A', '挨': 'A', '哎': 'A', '唉': 'A', '哀': 'A', '皑': 'A', '癌': 'A', '蔼': 'A', '矮': 'A', '艾': 'A', '碍': 'A', '爱': 'A', '隘': 'A',
  '鞍': 'A', '氨': 'A', '安': 'A', '俺': 'A', '按': 'A', '暗': 'A', '岸': 'A', '胺': 'A', '案': 'A', '昂': 'A', '盎': 'A', '凹': 'A', '敖': 'A', '熬': 'A',
  '翱': 'A', '袄': 'A', '傲': 'A', '奥': 'A', '懊': 'A', '澳': 'A', '芭': 'B', '捌': 'B', '扒': 'B', '叭': 'B', '吧': 'B', '笆': 'B', '八': 'B', '疤': 'B',
  '巴': 'B', '拔': 'B', '跋': 'B', '靶': 'B', '把': 'B', '坝': 'B', '霸': 'B', '罢': 'B', '爸': 'B', '白': 'B', '柏': 'B', '百': 'B', '摆': 'B', '佰': 'B',
  '败': 'B', '拜': 'B', '稗': 'B', '斑': 'B', '班': 'B', '搬': 'B', '扳': 'B', '颁': 'B', '板': 'B', '版': 'B', '扮': 'B', '拌': 'B', '伴': 'B', '瓣': 'B',
  '半': 'B', '办': 'B', '绊': 'B', '邦': 'B', '帮': 'B', '梆': 'B', '榜': 'B', '膀': 'B', '绑': 'B', '棒': 'B', '磅': 'B', '蚌': 'B', '镑': 'B', '傍': 'B',
  '谤': 'B', '苞': 'B', '褒': 'B', '剥': 'B', '雹': 'B', '保': 'B', '饱': 'B', '宝': 'B', '抱': 'B', '报': 'B', '暴': 'B', '豹': 'B', '鲍': 'B', '爆': 'B',
  '杯': 'B', '碑': 'B', '悲': 'B', '卑': 'B', '北': 'B', '辈': 'B', '背': 'B', '贝': 'B', '钡': 'B', '倍': 'B', '狈': 'B', '备': 'B', '惫': 'B', '焙': 'B',
  '被': 'B', '奔': 'B', '苯': 'B', '本': 'B', '笨': 'B', '崩': 'B', '绷': 'B', '甭': 'B', '泵': 'B', '蹦': 'B', '迸': 'B', '逼': 'B', '鼻': 'B', '比': 'B',
  '鄙': 'B', '笔': 'B', '彼': 'B', '碧': 'B', '蓖': 'B', '美': 'B', '弼': 'B', '毙': 'B', '币': 'B', '必': 'B', '辟': 'B', '壁': 'B', '避': 'B', '陛': 'B',
  '臂': 'B', '闭': 'B', '庇': 'B', '痹': 'B', '弊': 'B', '必': 'B', '辟': 'B', '壁': 'B', '避': 'B', '陛': 'B', '臂': 'B', '闭': 'B', '庇': 'B', '痹': 'B',
  '弊': 'B', '毕': 'B', '毙': 'B', '币': 'B', '必': 'B', '辟': 'B', '壁': 'B', '避': 'B', '陛': 'B', '臂': 'B', '闭': 'B', '庇': 'B', '痹': 'B', '弊': 'B',
  '毕': 'B', '毙': 'B', '币': 'B', '必': 'B', '辟': 'B', '壁': 'B', '避': 'B', '陛': 'B', '臂': 'B', '闭': 'B', '庇': 'B', '痹': 'B', '弊': 'B', '毕': 'B',
  '毙': 'B', '币': 'B', '必': 'B', '辟': 'B', '壁': 'B', '避': 'B', '陛': 'B', '臂': 'B', '闭': 'B', '庇': 'B', '痹': 'B', '弊': 'B', '毕': 'B', '毙': 'B',
  // 重点学校/组织用字（确保示例正确）
  '清': 'Q', '华': 'H', '大': 'D', '学': 'X', '北': 'B', '京': 'J', '香': 'X', '港': 'G', '哈': 'H', '佛': 'F', '复': 'F', '旦': 'D', '交': 'J', '通': 'T',
  '人': 'R', '民': 'M', '中': 'Z', '山': 'S', '厦': 'X', '门': 'M', '浙': 'Z', '江': 'J', '武': 'W', '汉': 'H', '南': 'N', '开': 'K', '天': 'T', '津': 'J',
  '重': 'C', '庆': 'Q', '台': 'T', '湾': 'W', '上': 'S', '海': 'H', '西': 'X', '安': 'A', '四': 'S', '川': 'C', '吉': 'J', '林': 'L', '黑': 'H', '龙': 'L',
  '江': 'J', '辽': 'L', '宁': 'N', '河': 'H', '南': 'N', '河': 'H', '北': 'B', '山': 'S', '西': 'X', '内': 'N', '蒙': 'M', '古': 'G', '青': 'Q', '海': 'H',
  '甘': 'G', '肃': 'S', '云': 'Y', '南': 'N', '贵': 'G', '州': 'Z', '西': 'X', '藏': 'Z', '陕': 'S', '西': 'X', '甘': 'G', '肃': 'S', '青': 'Q', '海': 'H',
  '宁': 'N', '夏': 'X', '新': 'X', '疆': 'J', '澳': 'A', '门': 'M',
  // 新增组织常用字（东星小学示例）
  '东': 'D', '星': 'X', '小': 'X', '学': 'X', '实': 'S', '验': 'Y', '第': 'D', '一': 'Y', '中': 'Z', '心': 'X', '教': 'J', '育': 'Y', '集': 'J', '团': 'T'
};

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
      deleteTarget: null
    }
  },
  mounted() {
    this.loadSchools();
    this.loadOrganizations();
    // 永久记忆：监听数据变化自动保存
    this.$watch('schools', this.saveSchools, { deep: true });
  },
  methods: {
    // 获取汉字拼音首字母（核心优化）
    getChineseFirstLetter(char) {
      // 英文字母直接返回大写
      if (/[a-zA-Z]/.test(char)) {
        return char.toUpperCase();
      }
      
      // 汉字查找映射表
      if (/[\u4e00-\u9fa5]/.test(char)) {
        return PINYIN_MAP[char] || 'Z'; // 未匹配到返回Z
      }
      
      // 其他字符（数字、符号等）忽略
      return '';
    },
    
    // 生成学校码（拼音首字母规则）
    generateSchoolCodePreview(name) {
      if (!name || typeof name !== 'string') return 'SCH';
      
      // 提取每个字符的首字母
      const letters = [];
      for (const char of name.trim()) {
        const letter = this.getChineseFirstLetter(char);
        if (letter) letters.push(letter);
        // 限制最多8个字母（避免过长）
        if (letters.length >= 8) break;
      }
      
      // 取前4个字母作为基础码
      let code = letters.slice(0, 4).join('');
      
      // 不足4位用X填充
      while (code.length < 4) {
        code += 'X';
      }
      
      return code;
    },
    
    // 生成组织码预览（与学校码相同逻辑）
    getOrgCodePreview(orgId) {
      if (!orgId) return '';
      const org = this.organizations.find(o => o.id === orgId);
      if (!org || !org.name) return '';
      return this.generateSchoolCodePreview(org.name); // 复用学校码生成逻辑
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
    
    // 优化：组织码获取逻辑（优先使用组织自身code，否则用首字母缩写）
    getOrgCodeById(orgId) {
      if (!orgId) return '';
      const org = this.organizations.find(o => o.id === orgId);
      // 优先使用组织配置的code，若无则返回首字母缩写（不修改原始数据）
      return org ? (org.code || this.getOrgCodePreview(orgId)) : '';
    },
    
    handleOrgChange() {
      if (this.formData.organizationId) {
        const org = this.organizations.find(o => o.id === this.formData.organizationId);
        if (org) {
          // 仅设置region，organizationCode由显示逻辑动态处理
          this.formData.region = org.region;
        }
      } else {
        this.formData.region = '';
      }
      this.clearSchoolCodeError();
      this.autoGenerateSchoolCodePreview(); // 重新生成预览
    },
    
    setNoExpiry() {
      this.formData.expiryDate = '';
      this.clearSchoolCodeError();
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
    
    // 确保学校码唯一（添加后缀）
    ensureUniqueSchoolCode(baseCode, currentId = null) {
      let uniqueCode = baseCode;
      let counter = 1;
      
      // 检查是否与其他学校冲突（排除当前编辑的学校）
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
    
    // 生成最终学校码（含唯一性处理）
    generateFinalSchoolCode(name, currentId = null) {
      const baseCode = this.generateSchoolCodePreview(name);
      return this.ensureUniqueSchoolCode(baseCode, currentId);
    },
    
    validateSchoolCode() {
      const code = this.formData.schoolCode.trim();
      // 允许空值（保存时会自动生成）
      if (!code) {
        this.schoolCodeError = '';
        return true;
      }
      
      // 格式校验：只能包含字母、数字、下划线
      if (!/^[a-zA-Z0-9_]+$/.test(code)) {
        this.schoolCodeError = '学校码只能包含字母、数字和下划线';
        return false;
      }
      
      // 唯一性校验（排除当前编辑项）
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
    
    // 初始化默认数据（带永久记忆）
    initDefaultData() {
      // 确保组织数据存在
      if (this.organizations.length === 0) {
        console.warn('组织数据为空，无法初始化关联学校');
        return [];
      }
      
      const beijingOrg = this.organizations.find(o => o.name.includes('北京'));
      const hongkongOrg = this.organizations.find(o => o.name.includes('香港'));
      
      // 使用新逻辑生成学校码
      const qhdxCode = this.ensureUniqueSchoolCode(this.generateSchoolCodePreview('清华大学'));
      const xgdxCode = this.ensureUniqueSchoolCode(this.generateSchoolCodePreview('香港大学'));
      const hefdxCode = this.ensureUniqueSchoolCode(this.generateSchoolCodePreview('哈佛大学'));
      
      return [
        {
          id: 1,
          name: '清华大学',
          schoolCode: qhdxCode, // 应为 QHDX
          organizationId: beijingOrg ? beijingOrg.id : '',
          organizationCode: beijingOrg ? this.getOrgCodeById(beijingOrg.id) : '', // 使用优化后的获取逻辑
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
          schoolCode: xgdxCode, // 应为 XGDX
          organizationId: hongkongOrg ? hongkongOrg.id : '',
          organizationCode: hongkongOrg ? this.getOrgCodeById(hongkongOrg.id) : '', // 使用优化后的获取逻辑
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
          schoolCode: hefdxCode, // 应为 HFDX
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
    
    // 永久记忆核心：自动保存到localStorage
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
      this.formData = {
        id: Date.now(),
        name: '',
        schoolCode: '',
        organizationId: '',
        organizationCode: '', // 不再存储organizationCode，由显示逻辑动态处理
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
      // 深拷贝避免引用问题
      this.formData = {
        id: school.id,
        name: school.name,
        schoolCode: school.schoolCode,
        organizationId: school.organizationId,
        organizationCode: '', // 编辑时清空，由显示逻辑动态处理
        region: school.region,
        disabled: school.disabled,
        expiryDate: school.expiryDate ? school.expiryDate.split('T')[0] : '',
        description: school.description || '',
        createdAt: school.createdAt,
        updatedAt: school.updatedAt
      };
      
      // 验证关联组织是否存在
      if (this.formData.organizationId && !this.getOrgNameById(this.formData.organizationId)) {
        this.formData.organizationId = '';
      }
      
      // 生成预览（如果学校码为空）
      if (!this.formData.schoolCode) {
        this.schoolCodePreview = this.generateSchoolCodePreview(this.formData.name);
      }
      
      this.showModal = true;
    },
    
    closeModal() {
      this.showModal = false;
      this.clearSchoolCodeError();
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
      
      // 处理学校码：空则自动生成（使用拼音首字母规则）
      let schoolCode = this.formData.schoolCode.trim();
      if (!schoolCode) {
        schoolCode = this.generateFinalSchoolCode(this.formData.name, this.isEditMode ? this.formData.id : null);
      }
      this.formData.schoolCode = schoolCode;
      
      // 验证学校码
      if (!this.validateSchoolCode()) {
        return;
      }
      
      // 处理组织关联：仅保存organizationId，organizationCode由显示逻辑动态处理
      if (this.formData.organizationId) {
        const org = this.organizations.find(o => o.id === this.formData.organizationId);
        if (!org) {
          this.formData.organizationId = '';
        }
      }
      
      const now = new Date();
      if (this.isEditMode) {
        this.formData.updatedAt = now; // 更新最后修改时间
        const index = this.schools.findIndex(s => s.id === this.formData.id);
        if (index !== -1) {
          // 仅更新必要字段，organizationCode不存储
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
        // 不存储organizationCode，由显示逻辑动态处理
        this.schools.push({
          id: this.formData.id,
          name: this.formData.name,
          schoolCode: this.formData.schoolCode,
          organizationId: this.formData.organizationId,
          organizationCode: '', // 明确不存储
          region: this.formData.region,
          disabled: this.formData.disabled,
          expiryDate: this.formData.expiryDate,
          description: this.formData.description,
          createdAt: now,
          updatedAt: now
        });
        alert('学校创建成功！');
      }
      
      // 自动触发保存（通过watch）
      this.closeModal();
    },
    
    manageUsers(school) {
      this.$router.push(`/home/users?schoolId=${school.id}&schoolName=${encodeURIComponent(school.name)}`);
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
}
</script>



<style scoped>
.last-modified {
  font-weight: 500;
  color: #1976d2;
  background-color: #e3f2fd;
  border-radius: 4px;
  padding: 2px 6px;
}

/* 新增组织码显示区域样式（保持与原有风格一致） */
.org-code-display {
  background-color: #f8f9fa;
  border: 1px solid #e9ecef;
  border-radius: 4px;
  padding: 8px 12px;
  margin-top: 4px;
  min-height: 36px;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.code-value {
  font-family: 'Courier New', monospace;
  font-weight: 600;
  color: #1a365d;
  font-size: 1.1em;
  letter-spacing: 1px;
}

.code-hint {
  font-size: 0.85em;
  color: #6c757d;
  margin-top: 2px;
}

.schools-container {
  padding: 20px;
  background: #f5f7fa;
  min-height: 100vh;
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
}

.org-inherited {
  color: #1976d2;
  font-weight: 500;
}

.readonly-input {
  background-color: #f8f9fa;
  cursor: not-allowed;
  color: #555;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 25px;
  padding-bottom: 15px;
  border-bottom: 1px solid #e0e0e0;
}

.page-header h2 {
  margin: 0;
  color: #333;
  font-size: 24px;
}

.header-actions {
  display: flex;
  gap: 10px;
}

.btn-secondary {
  background-color: #4caf50;
  color: white;
  border: none;
  padding: 10px 20px;
  border-radius: 4px;
  font-size: 16px;
  cursor: pointer;
  transition: background-color 0.3s;
}

.btn-secondary:hover {
  background-color: #3d8b40;
}

.table-container {
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.08);
  overflow: hidden;
  position: relative;
}

table {
  width: 100%;
  border-collapse: collapse;
}

th, td {
  padding: 14px 16px;
  text-align: left;
  border-bottom: 1px solid #eee;
}

th {
  background-color: #f8f9fa;
  font-weight: 600;
  color: #555;
  font-size: 15px;
}

tbody tr:hover {
  background-color: #f9fbfd;
}

.region-badge {
  display: inline-block;
  padding: 3px 10px;
  border-radius: 12px;
  font-size: 13px;
  font-weight: 500;
}

.region-badge.domestic {
  background-color: #e3f2fd;
  color: #1976d2;
}

.region-badge.hongkong {
  background-color: #fff8e1;
  color: #ff9800;
}

.region-badge.international {
  background-color: #e8f5e9;
  color: #388e3c;
}

.status-badge {
  display: inline-block;
  padding: 3px 10px;
  border-radius: 12px;
  font-size: 13px;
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
}

.btn-primary {
  background-color: #0066cc;
  color: white;
  border: none;
  padding: 10px 20px;
  border-radius: 4px;
  font-size: 16px;
  cursor: pointer;
  transition: background-color 0.3s;
}

.btn-primary:hover {
  background-color: #0052a3;
}

.btn-edit {
  background-color: #2196f3;
  color: white;
  border: none;
  padding: 6px 12px;
  border-radius: 4px;
  font-size: 14px;
  cursor: pointer;
  transition: background-color 0.3s;
}

.btn-edit:hover {
  background-color: #0b7dda;
}

.btn-manage {
  background-color: #9c27b0;
  color: white;
  border: none;
  padding: 6px 12px;
  border-radius: 4px;
  font-size: 14px;
  cursor: pointer;
  transition: background-color 0.3s;
}

.btn-manage:hover {
  background-color: #7b1fa2;
}

.btn-delete {
  background-color: #f44336;
  color: white;
  border: none;
  padding: 6px 12px;
  border-radius: 4px;
  font-size: 14px;
  cursor: pointer;
  transition: background-color 0.3s;
}

.btn-delete:hover {
  background-color: #d32f2f;
}

.empty-state {
  text-align: center;
  padding: 40px 20px;
  color: #777;
}

.empty-icon {
  font-size: 48px;
  margin-bottom: 15px;
}

.empty-state p {
  margin: 10px 0 20px;
  font-size: 18px;
}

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
  border-radius: 10px;
  box-shadow: 0 5px 30px rgba(0, 0, 0, 0.3);
  width: 650px;
  max-width: 95%;
  max-height: 90vh;
  overflow-y: auto;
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
  font-size: 20px;
}

.close-btn {
  background: none;
  border: none;
  font-size: 28px;
  color: #999;
  cursor: pointer;
  padding: 0;
  width: 36px;
  height: 36px;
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
  padding: 25px;
}

.form-row {
  display: flex;
  margin-bottom: 20px;
  gap: 20px;
}

.form-group {
  flex: 1;
}

.form-group.half {
  flex: 0 0 calc(50% - 10px);
}

.form-group.full {
  flex: 1 1 100%;
}

label {
  display: block;
  margin-bottom: 8px;
  font-weight: 500;
  color: #333;
  font-size: 15px;
}

.required {
  color: #f44336;
  margin-left: 4px;
  font-size: 18px;
  line-height: 1;
}

input[type="text"],
input[type="date"],
select,
textarea {
  width: 100%;
  padding: 10px 14px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 15px;
  transition: border-color 0.3s;
  box-sizing: border-box;
}

input.error {
  border-color: #f44336;
  box-shadow: 0 0 0 2px rgba(244, 67, 54, 0.15);
}

input:focus,
select:focus,
textarea:focus {
  outline: none;
  border-color: #0066cc;
  box-shadow: 0 0 0 2px rgba(0, 102, 204, 0.15);
}

.hint {
  margin-top: 6px;
  font-size: 13px;
  color: #777;
  font-style: italic;
}

.error-message {
  color: #f44336;
  font-size: 13px;
  margin-top: 4px;
  display: block;
}

.code-input-group {
  position: relative;
}

.code-preview {
  position: absolute;
  right: 10px;
  top: 32px;
  background: #e3f2fd;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 13px;
  color: #0d47a1;
  white-space: nowrap;
  z-index: 10;
}

.switch-container {
  display: flex;
  align-items: center;
  gap: 12px;
}

.switch {
  position: relative;
  display: inline-block;
  width: 52px;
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
  background-color: #ccc;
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
}

input:checked + .slider {
  background-color: #4caf50;
}

input:checked + .slider:before {
  transform: translateX(26px);
}

.switch-label {
  display: flex;
  flex-direction: column;
}

.switch-hint {
  font-size: 13px;
  color: #777;
  margin-top: 2px;
}

.date-input-group {
  display: flex;
  gap: 10px;
}

.btn-clear {
  background-color: #e0e0e0;
  border: none;
  padding: 10px 15px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  transition: background-color 0.3s;
  flex-shrink: 0;
}

.btn-clear:hover {
  background-color: #d0d0d0;
}

.time-info {
  background-color: #f8f9fa;
  border-radius: 8px;
  padding: 15px;
  margin: 20px 0;
  border-left: 3px solid #0066cc;
}

.info-item {
  display: flex;
  margin-bottom: 8px;
  font-size: 14px;
}

.info-label {
  color: #666;
  min-width: 90px;
  font-weight: 500;
}

.form-footer {
  margin-top: 10px;
  padding-top: 20px;
  border-top: 1px solid #eee;
}

.required-note {
  font-size: 14px;
  color: #666;
  margin-bottom: 15px;
  padding-left: 5px;
}

.buttons {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

.btn-cancel {
  background-color: #e0e0e0;
  color: #333;
  border: none;
  padding: 10px 20px;
  border-radius: 4px;
  font-size: 16px;
  cursor: pointer;
  transition: background-color 0.3s;
}

.btn-cancel:hover {
  background-color: #cfcfcf;
}

.btn-confirm {
  background-color: #0066cc;
  color: white;
  border: none;
  padding: 10px 25px;
  border-radius: 4px;
  font-size: 16px;
  cursor: pointer;
  transition: background-color 0.3s;
}

.btn-confirm:hover {
  background-color: #0052a3;
}

.delete-confirm-modal {
  max-width: 450px;
  width: 90%;
}

.delete-body {
  text-align: center;
  padding: 30px 25px;
}

.warning-icon {
  font-size: 48px;
  margin-bottom: 15px;
  color: #ffc107;
}

.confirm-text {
  font-size: 18px;
  margin: 15px 0;
  color: #333;
}

.confirm-text strong {
  color: #f44336;
}

.warning-text {
  color: #e53935;
  font-size: 15px;
  margin-bottom: 25px;
  line-height: 1.5;
}

.btn-delete-confirm {
  background-color: #f44336;
  color: white;
  border: none;
  padding: 10px 25px;
  border-radius: 4px;
  font-size: 16px;
  cursor: pointer;
  transition: background-color 0.3s;
  margin-left: 12px;
}

.btn-delete-confirm:hover {
  background-color: #d32f2f;
}

.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.3s;
}

.modal-fade-enter,
.modal-fade-leave-to {
  opacity: 0;
}
</style>