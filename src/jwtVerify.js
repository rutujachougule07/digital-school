// jwtVerify.js
import jwt from 'jsonwebtoken';

const secretKey = 'sat@ry436$292aCh5!#If^fu-5%l%zh@32di))^4003';

const jwtVerify = (token) => {
  try {
    return jwt.verify(token, secretKey);
  } catch (err) {
    return null;
  }
};

export default jwtVerify;
