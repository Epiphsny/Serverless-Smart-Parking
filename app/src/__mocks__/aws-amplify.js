const Amplify = {
  configure: jest.fn(),
};

const Auth = {
  currentAuthenticatedUser: jest.fn().mockImplementation(() =>
    Promise.resolve({
      attributes: { sub: 'test-driver-id' },
      username: 'test-user',
    })
  ),

  currentSession: jest.fn().mockImplementation(() =>
    Promise.resolve({
      getIdToken: () => ({
        getJwtToken: () => 'mock-jwt-token-for-tests',
      }),
      getAccessToken: () => ({
        getJwtToken: () => 'mock-access-token',
      }),
    })
  ),
};

module.exports = { Amplify, Auth };