const crypto = require('crypto');

const generateVerificationHash = (receiptData) => {
    // Create a string with essential receipt data
    const hashString = `${receiptData.receiptNumber}-${receiptData.tenantName}-${receiptData.amount}-${Date.now()}`;
    
    // Generate SHA-256 hash
    const hash = crypto.createHash('sha256');
    hash.update(hashString);
    
    // Return hex digest
    return hash.digest('hex');
};

module.exports = { generateVerificationHash };