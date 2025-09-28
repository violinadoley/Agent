const { ethers } = require('ethers');

class ENSManager {
    constructor() {
        // Use Ethereum mainnet for ENS resolution
        this.mainnetProvider = new ethers.JsonRpcProvider(
            process.env.ETHEREUM_MAINNET_RPC || 'https://ethereum.publicnode.com'
        );
        
        // For local ENS storage (demo purposes)
        this.localENSStorage = new Map();
        
        // Initialize some demo ENS names for testing
        this.initializeDemoENS();
    }
    
    initializeDemoENS() {
        // Demo ENS names for hackathon presentation
        const demoAccounts = [
            { address: '0x742d35Cc6634C0532925a3b8D4C9db96e6d5b2c4', ens: 'alice.eth' },
            { address: '0x8ba1f109551bD432803012645Hac136c9c1619b2', ens: 'bob.eth' },
            { address: '0x1234567890123456789012345678901234567890', ens: 'charlie.eth' },
            { address: '0x9876543210987654321098765432109876543210', ens: 'dinner-gang.eth' }
        ];
        
        demoAccounts.forEach(account => {
            this.localENSStorage.set(account.address.toLowerCase(), account.ens);
            this.localENSStorage.set(account.ens, account.address.toLowerCase());
        });
    }
    
    async resolveAddress(ensName) {
        try {
            // Check local storage first (for demo)
            const localAddress = this.localENSStorage.get(ensName);
            if (localAddress) {
                return localAddress;
            }
            
            // Try mainnet ENS
            const address = await this.mainnetProvider.resolveName(ensName);
            return address ? address.toLowerCase() : null;
        } catch (error) {
            console.warn(`ENS address resolution failed for ${ensName}:`, error.message);
            return null;
        }
    }
    
    async resolveENS(address) {
        try {
            const normalizedAddress = address.toLowerCase();
            
            // Check local storage first (for demo)
            const localENS = this.localENSStorage.get(normalizedAddress);
            if (localENS) {
                return localENS;
            }
            
            // Try mainnet ENS reverse resolution
            const ensName = await this.mainnetProvider.lookupAddress(address);
            return ensName || this.generateFallbackENS(address);
        } catch (error) {
            console.warn(`ENS reverse resolution failed for ${address}:`, error.message);
            return this.generateFallbackENS(address);
        }
    }
    
    generateFallbackENS(address) {
        return `user-${address.slice(2, 8)}.eth`;
    }
    
    async getDisplayName(address) {
        const ensName = await this.resolveENS(address);
        return ensName || `${address.slice(0, 6)}...${address.slice(-4)}`;
    }
    
    // Store ENS name locally (for demo purposes)
    setLocalENS(address, ensName) {
        const normalizedAddress = address.toLowerCase();
        this.localENSStorage.set(normalizedAddress, ensName);
        this.localENSStorage.set(ensName, normalizedAddress);
    }
    
    // Get all local ENS mappings (for demo)
    getAllLocalENS() {
        const mappings = {};
        for (const [key, value] of this.localENSStorage.entries()) {
            if (key.startsWith('0x')) {
                mappings[key] = value;
            }
        }
        return mappings;
    }
    
    // Validate ENS name format
    isValidENSName(name) {
        return /^[a-z0-9-]+\.eth$/.test(name);
    }
    
    // Generate random ENS name for demo
    generateRandomENS() {
        const adjectives = ['happy', 'clever', 'bright', 'swift', 'brave', 'kind'];
        const nouns = ['panda', 'tiger', 'eagle', 'whale', 'fox', 'wolf'];
        
        const adjective = adjectives[Math.floor(Math.random() * adjectives.length)];
        const noun = nouns[Math.floor(Math.random() * nouns.length)];
        const number = Math.floor(Math.random() * 999);
        
        return `${adjective}-${noun}-${number}.eth`;
    }
    
    // Batch resolve multiple addresses
    async batchResolveENS(addresses) {
        const promises = addresses.map(address => this.resolveENS(address));
        const results = await Promise.allSettled(promises);
        
        return addresses.reduce((acc, address, index) => {
            const result = results[index];
            acc[address] = result.status === 'fulfilled' ? result.value : this.generateFallbackENS(address);
            return acc;
        }, {});
    }
}

// Frontend-compatible ENS utilities
class ClientENSManager {
    constructor(provider) {
        this.provider = provider;
        this.cache = new Map();
    }
    
    async resolveENS(address) {
        // Check cache first
        if (this.cache.has(address)) {
            return this.cache.get(address);
        }
        
        try {
            const ensName = await this.provider.lookupAddress(address);
            const result = ensName || `user-${address.slice(2, 8)}.eth`;
            
            // Cache the result
            this.cache.set(address, result);
            return result;
        } catch (error) {
            const fallback = `user-${address.slice(2, 8)}.eth`;
            this.cache.set(address, fallback);
            return fallback;
        }
    }
    
    async resolveAddress(ensName) {
        try {
            return await this.provider.resolveName(ensName);
        } catch (error) {
            console.warn('ENS resolution failed:', error.message);
            return null;
        }
    }
    
    clearCache() {
        this.cache.clear();
    }
}

module.exports = {
    ENSManager,
    ClientENSManager
};

