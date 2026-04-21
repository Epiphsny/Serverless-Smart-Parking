const awsConfig = {
  Auth: {
    region: "ca-central-1",
    userPoolId: "ca-central-1_sqt34a9Ai",
    userPoolWebClientId: "6ek2jsssmtg2ageb8bpc53aalf",
    authenticationFlowType: "USER_SRP_AUTH",
  },
  api: {
    reservationsEndpoint:
      "https://95ehvhmwbi.execute-api.ca-central-1.amazonaws.com/default/getReservations",
    createReservationEndpoint:
      "https://dn35uam5c5.execute-api.ca-central-1.amazonaws.com/reservations",
  },
};

export default awsConfig;