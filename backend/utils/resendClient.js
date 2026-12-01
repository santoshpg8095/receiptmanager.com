const { Resend } = require('resend');

const createResendClientProvider = (initializationMessage) => {
    let resendClient;

    return () => {
        if (!resendClient) {
            const apiKey = process.env.RESEND_API_KEY;
            if (!apiKey) {
                throw new Error('RESEND_API_KEY environment variable is required');
            }
            resendClient = new Resend(apiKey);
            console.log(initializationMessage);
        }
        return resendClient;
    };
};

module.exports = createResendClientProvider;
