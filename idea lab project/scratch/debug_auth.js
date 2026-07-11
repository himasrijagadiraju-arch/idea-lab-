const axios = require('axios');

async function testAuth() {
  const baseURL = 'http://localhost:5000/api';
  
  try {
    console.log('--- Testing User Management and Login ---');
    
    // 1. Login as coordinator to get token
    const loginRes = await axios.post(`${baseURL}/auth/login`, {
      email: 'coordinator@idealab.edu',
      password: 'coordinator123'
    });
    const token = loginRes.data.token;
    console.log('LoggedIn as Coordinator. Token received.');

    // 2. Create a new lab incharge
    const testEmail = `test_incharge_${Date.now()}@example.com`;
    const createRes = await axios.post(`${baseURL}/auth/users`, {
      name: 'Test Incharge',
      email: testEmail,
      password: 'password123',
      role: 'lab_incharge'
    }, {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log('Created new user with role:', createRes.data.user.role);

    // 3. Try to login with new user
    const userLoginRes = await axios.post(`${baseURL}/auth/login`, {
      email: testEmail,
      password: 'password123'
    });
    console.log('LoggedIn as New User. Role in response:', userLoginRes.data.user.role);

    if (userLoginRes.data.user.role === 'lab_incharge') {
      console.log('✅ Role is correct!');
    } else {
      console.log('❌ Role is WRONG!');
    }

  } catch (err) {
    console.error('Test failed:', err.response?.data?.message || err.message);
  }
}

testAuth();
