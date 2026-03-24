import { getSupabaseClient } from '../storage/database/supabase-client'

const client = getSupabaseClient()

// 初始化超级管理员账户
export async function initSuperAdmin() {
  const { data: existingAdmin } = await client
    .from('users')
    .select('*')
    .eq('role', 'super_admin')
    .single()
  
  if (!existingAdmin) {
    await client
      .from('users')
      .insert({
        name: '超级管理员',
        account: 'admin@system.com',
        password: 'admin123', // 实际项目应该加密
        role: 'super_admin',
        status: 'enabled'
      })
  }
}

// 登录验证
export async function login(account, password) {
  const { data, error } = await client
    .from('users')
    .select('*')
    .eq('account', account)
    .eq('password', password)
    .eq('role', 'super_admin')
    .eq('status', 'enabled')
    .single()
  
  if (error || !data) {
    return { success: false, message: '登录失败，请检查账户密码或权限' }
  }
  
  // 检查是否过期
  if (data.expire_date && new Date(data.expire_date) < new Date()) {
    return { success: false, message: '账户已过期' }
  }
  
  return { success: true, user: data }
}

// ========== 组织管理 ==========
export async function getOrganizations() {
  const { data, error } = await client
    .from('organizations')
    .select('*')
    .order('created_at', { ascending: false })
  
  if (error) return []
  return data
}

export async function createOrganization(org) {
  const { data, error } = await client
    .from('organizations')
    .insert(org)
    .select()
    .single()
  
  if (error) return { success: false, message: error.message }
  return { success: true, data }
}

export async function updateOrganization(id, org) {
  const { data, error } = await client
    .from('organizations')
    .update({ ...org, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single()
  
  if (error) return { success: false, message: error.message }
  return { success: true, data }
}

export async function deleteOrganization(id) {
  // 先删除该组织下的所有用户
  await client.from('users').delete().eq('org_id', id)
  // 删除关联学校
  await client.from('schools').update({ parent_org_id: null }).eq('parent_org_id', id)
  // 删除组织
  const { error } = await client.from('organizations').delete().eq('id', id)
  
  if (error) return { success: false, message: error.message }
  return { success: true }
}

// ========== 学校管理 ==========
export async function getSchools() {
  const { data, error } = await client
    .from('schools')
    .select('*, organizations(name)')
    .order('created_at', { ascending: false })
  
  if (error) return []
  return data
}

export async function createSchool(school) {
  const { data, error } = await client
    .from('schools')
    .insert(school)
    .select()
    .single()
  
  if (error) return { success: false, message: error.message }
  return { success: true, data }
}

export async function updateSchool(id, school) {
  const { data, error } = await client
    .from('schools')
    .update({ ...school, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single()
  
  if (error) return { success: false, message: error.message }
  return { success: true, data }
}

export async function deleteSchool(id) {
  // 先删除该学校下的所有用户
  await client.from('users').delete().eq('school_id', id)
  // 删除学校
  const { error } = await client.from('schools').delete().eq('id', id)
  
  if (error) return { success: false, message: error.message }
  return { success: true }
}

// ========== 用户管理 ==========
export async function getUsers() {
  const { data, error } = await client
    .from('users')
    .select('*, organizations(name, code, region), schools(name, code, region)')
    .order('created_at', { ascending: false })
  
  if (error) return []
  return data
}

export async function createUser(user) {
  const { data, error } = await client
    .from('users')
    .insert(user)
    .select()
    .single()
  
  if (error) return { success: false, message: error.message }
  return { success: true, data }
}

export async function updateUser(id, user) {
  const { data, error } = await client
    .from('users')
    .update({ ...user, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single()
  
  if (error) return { success: false, message: error.message }
  return { success: true, data }
}

export async function deleteUser(id) {
  const { error } = await client.from('users').delete().eq('id', id)
  
  if (error) return { success: false, message: error.message }
  return { success: true }
}

// 生成账号后缀
export function generateAccountSuffix(orgId, schoolId, orgs, schools) {
  if (schoolId) {
    const school = schools.find(s => s.id === schoolId)
    if (school) {
      return `@${school.code}${school.region || ''}`
    }
  }
  if (orgId) {
    const org = orgs.find(o => o.id === orgId)
    if (org) {
      return `@${org.code}${org.region || ''}`
    }
  }
  return ''
}
