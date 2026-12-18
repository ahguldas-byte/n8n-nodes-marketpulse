import type {
	IDataObject,
	IExecuteFunctions,
	IHttpRequestOptions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
} from 'n8n-workflow';
import { NodeApiError, NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';

const ENDPOINT = 'https://intel-rapidapi-hub.onrender.com/mcp';

const OPERATION_TO_TOOL: Record<string, string> = {
	arbitrage: 'get_polymarket_kalshi_arbitrage',
	shopify: 'analyze_shopify_app_pain_points',
	chrome: 'analyze_chrome_extension_saas',
	steam: 'analyze_steam_game_pain_points',
	appstore: 'analyze_apple_app_store_pain_points',
	football: 'get_football_lineup_shock',
};

export class MarketPulse implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'MarketPulse',
		name: 'marketPulse',
		icon: 'file:marketpulse.svg',
		group: ['transform'],
		version: [1],
		subtitle: '={{$parameter["operation"]}}',
		description: 'Get market data from the MarketPulse API',
		defaults: {
			name: 'MarketPulse',
		},
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		usableAsTool: true,
		credentials: [
			{
				name: 'marketPulseApi',
				required: false,
			},
		],
		properties: [
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				options: [
					{
						name: 'Get Apple App Store Insights',
						value: 'appstore',
						description: 'Search the App Store or its top charts and summarise low-rated reviews',
						action: 'Get apple app store insights',
					},
					{
						name: 'Get Chrome Web Store Insights',
						value: 'chrome',
						description: 'Search Chrome extensions with user counts, ratings and developer contact',
						action: 'Get chrome web store insights',
					},
					{
						name: 'Get Football Lineups',
						value: 'football',
						description: 'Get confirmed starting lineups and missing key players for upcoming matches',
						action: 'Get football lineups',
					},
					{
						name: 'Get Polymarket vs Kalshi Price Gaps',
						value: 'arbitrage',
						description: 'Match events listed on both venues and compare their prices',
						action: 'Get polymarket vs kalshi price gaps',
					},
					{
						name: 'Get Shopify App Store Insights',
						value: 'shopify',
						description: 'Search Shopify apps and summarise low-rated reviews',
						action: 'Get shopify app store insights',
					},
					{
						name: 'Get Steam Game Insights',
						value: 'steam',
						description: 'Search Steam games with player counts, review stats and complaints',
						action: 'Get steam game insights',
					},
				],
				default: 'arbitrage',
			},
			{
				displayName: 'Max Markets per Venue',
				name: 'maxMarkets',
				type: 'number',
				default: 100,
				typeOptions: { minValue: 25, maxValue: 400 },
				displayOptions: { show: { operation: ['arbitrage'] } },
			},
			{
				displayName: 'Min Price Difference (%)',
				name: 'minDivergencePct',
				type: 'number',
				default: 1,
				displayOptions: { show: { operation: ['arbitrage'] } },
			},
			{
				displayName: 'Category',
				name: 'category',
				type: 'options',
				options: [
					{ name: 'All', value: 'all' },
					{ name: 'Crypto', value: 'crypto' },
					{ name: 'Economics', value: 'economics' },
					{ name: 'Politics', value: 'politics' },
					{ name: 'Sports', value: 'sports' },
					{ name: 'Tech', value: 'tech' },
				],
				default: 'all',
				displayOptions: { show: { operation: ['arbitrage'] } },
			},
			{
				displayName: 'Keyword Filter',
				name: 'search',
				type: 'string',
				default: '',
				placeholder: 'e.g. bitcoin',
				displayOptions: { show: { operation: ['arbitrage'] } },
			},
			{
				displayName: 'Search Query',
				name: 'query',
				type: 'string',
				default: '',
				placeholder: 'e.g. habit tracker',
				description: 'Keyword to search for in the selected store',
				displayOptions: { show: { operation: ['shopify', 'chrome', 'steam', 'appstore'] } },
			},
			{
				displayName: 'Steam App ID',
				name: 'appId',
				type: 'string',
				default: '',
				placeholder: 'e.g. 2379780',
				description: 'Look up one specific game instead of searching',
				displayOptions: { show: { operation: ['steam'] } },
			},
			{
				displayName: 'Chart',
				name: 'chart',
				type: 'options',
				options: [
					{ name: 'None (Use Search Query)', value: '' },
					{ name: 'Top Free', value: 'topfree' },
					{ name: 'Top Grossing', value: 'topgrossing' },
					{ name: 'Top Paid', value: 'toppaid' },
				],
				default: '',
				displayOptions: { show: { operation: ['appstore'] } },
			},
			{
				displayName: 'Country Code',
				name: 'country',
				type: 'string',
				default: 'us',
				description: 'Two-letter store country code',
				displayOptions: { show: { operation: ['steam', 'appstore'] } },
			},
			{
				displayName: 'Leagues',
				name: 'leagues',
				type: 'string',
				default: 'eng.1,esp.1,ita.1,ger.1,uefa.champions',
				description: 'Comma-separated ESPN league codes',
				displayOptions: { show: { operation: ['football'] } },
			},
			{
				displayName: 'Match Date',
				name: 'date',
				type: 'string',
				default: 'today',
				description: 'Today, tomorrow, or a date as YYYYMMDD',
				displayOptions: { show: { operation: ['football'] } },
			},
			{
				displayName: 'Limit',
				name: 'limit',
				type: 'number',
				default: 50,
				description: 'Max number of results to return',
				typeOptions: { minValue: 1 },
				displayOptions: { show: { operation: ['shopify', 'chrome', 'steam', 'appstore', 'football'] } },
			},
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];

		let hasCredentials = false;
		try {
			const creds = await this.getCredentials('marketPulseApi');
			hasCredentials = Boolean(creds?.apiKey);
		} catch {
			hasCredentials = false;
		}

		for (let i = 0; i < items.length; i++) {
			try {
				const operation = this.getNodeParameter('operation', i) as string;
				const tool = OPERATION_TO_TOOL[operation];
				if (!tool) {
					throw new NodeOperationError(this.getNode(), `Unknown operation: ${operation}`, {
						itemIndex: i,
					});
				}

				const args: IDataObject = {};
				if (operation === 'arbitrage') {
					args.max_markets = this.getNodeParameter('maxMarkets', i, 100) as number;
					args.min_divergence_pct = this.getNodeParameter('minDivergencePct', i, 1) as number;
					args.category = this.getNodeParameter('category', i, 'all') as string;
					args.search = this.getNodeParameter('search', i, '') as string;
				} else if (operation === 'football') {
					args.leagues = this.getNodeParameter('leagues', i) as string;
					args.date = this.getNodeParameter('date', i, 'today') as string;
					args.limit = this.getNodeParameter('limit', i, 50) as number;
				} else {
					args.query = this.getNodeParameter('query', i, '') as string;
					args.limit = this.getNodeParameter('limit', i, 50) as number;
					if (operation === 'steam') {
						args.app_id = this.getNodeParameter('appId', i, '') as string;
					}
					if (operation === 'steam' || operation === 'appstore') {
						args.country = this.getNodeParameter('country', i, 'us') as string;
					}
					if (operation === 'appstore') {
						args.chart = this.getNodeParameter('chart', i, '') as string;
					}
				}

				const options: IHttpRequestOptions = {
					method: 'POST',
					url: ENDPOINT,
					headers: { Accept: 'application/json' },
					body: {
						jsonrpc: '2.0',
						id: i + 1,
						method: 'tools/call',
						params: { name: tool, arguments: args },
					},
					json: true,
				};

				const response = (
					hasCredentials
						? await this.helpers.httpRequestWithAuthentication.call(this, 'marketPulseApi', options)
						: await this.helpers.httpRequest(options)
				) as IDataObject;

				if (response.error) {
					throw new NodeApiError(this.getNode(), response.error as never, { itemIndex: i });
				}
				const result = (response.result ?? {}) as IDataObject;
				const content = (result.content as Array<{ text?: string }> | undefined) ?? [];
				const text = content[0]?.text ?? '';
				if (result.isError) {
					throw new NodeOperationError(this.getNode(), text || 'MarketPulse returned an error', {
						itemIndex: i,
					});
				}
				const parsed = (result.structuredContent as IDataObject | undefined) ??
					(text ? (JSON.parse(text) as IDataObject) : {});

				returnData.push({ json: parsed, pairedItem: { item: i } });
			} catch (error) {
				if (this.continueOnFail()) {
					returnData.push({
						json: { error: (error as Error).message },
						pairedItem: { item: i },
					});
					continue;
				}
				if (error instanceof NodeApiError || error instanceof NodeOperationError) throw error;
				throw new NodeOperationError(this.getNode(), error as Error, { itemIndex: i });
			}
		}

		return [returnData];
	}
}
