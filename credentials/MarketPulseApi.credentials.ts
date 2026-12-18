import type {
	IAuthenticateGeneric,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class MarketPulseApi implements ICredentialType {
	name = 'marketPulseApi';

	displayName = 'MarketPulse API';

	icon = 'file:../nodes/MarketPulse/marketpulse.svg' as const;

	documentationUrl = 'https://github.com/ahguldas-byte/n8n-nodes-marketpulse#credentials';

	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			description:
				'Pro API key. The node also works without credentials on the free tier (15 calls a day).',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '=Bearer {{$credentials.apiKey}}',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: 'https://intel-rapidapi-hub.onrender.com',
			url: '/health',
			method: 'GET',
		},
	};
}
