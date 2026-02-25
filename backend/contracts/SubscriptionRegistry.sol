// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title SubscriptionRegistry
 * @notice A simple on-chain registry for subscription end timestamps
 * @dev Only the owner (backend) can update subscriber data
 */
contract SubscriptionRegistry {
    /// @notice Contract owner (backend wallet)
    address public owner;

    /// @notice Mapping from subscriber address to subscription end timestamp
    mapping(address => uint256) public subscribers;

    /// @notice Emitted when a subscriber's end timestamp is updated
    event SubscriberUpdated(address indexed subscriber, uint256 endTimestamp);

    /// @notice Emitted when ownership is transferred
    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);

    /// @notice Only owner can call this function
    modifier onlyOwner() {
        require(msg.sender == owner, "SubscriptionRegistry: caller is not the owner");
        _;
    }

    /// @notice Initialize the contract with the deployer as owner
    constructor() {
        owner = msg.sender;
        emit OwnershipTransferred(address(0), msg.sender);
    }

    /**
     * @notice Set or update a subscriber's end timestamp
     * @param subscriber The subscriber's wallet address
     * @param endTimestamp Unix timestamp when subscription expires
     */
    function setSubscriber(address subscriber, uint256 endTimestamp) external onlyOwner {
        require(subscriber != address(0), "SubscriptionRegistry: invalid subscriber address");
        subscribers[subscriber] = endTimestamp;
        emit SubscriberUpdated(subscriber, endTimestamp);
    }

    /**
     * @notice Set multiple subscribers at once (batch update)
     * @param _subscribers Array of subscriber addresses
     * @param _endTimestamps Array of corresponding end timestamps
     */
    function setSubscribersBatch(
        address[] calldata _subscribers,
        uint256[] calldata _endTimestamps
    ) external onlyOwner {
        require(
            _subscribers.length == _endTimestamps.length,
            "SubscriptionRegistry: arrays length mismatch"
        );
        for (uint256 i = 0; i < _subscribers.length; i++) {
            require(_subscribers[i] != address(0), "SubscriptionRegistry: invalid subscriber address");
            subscribers[_subscribers[i]] = _endTimestamps[i];
            emit SubscriberUpdated(_subscribers[i], _endTimestamps[i]);
        }
    }

    /**
     * @notice Check if an address has an active subscription
     * @param subscriber The address to check
     * @return True if subscription is active (end timestamp > current time)
     */
    function isSubscriptionActive(address subscriber) external view returns (bool) {
        return subscribers[subscriber] > block.timestamp;
    }

    /**
     * @notice Get subscription end timestamp for an address
     * @param subscriber The address to check
     * @return Unix timestamp when subscription expires (0 if never subscribed)
     */
    function getSubscriptionEnd(address subscriber) external view returns (uint256) {
        return subscribers[subscriber];
    }

    /**
     * @notice Transfer ownership to a new address
     * @param newOwner The new owner address
     */
    function transferOwnership(address newOwner) external onlyOwner {
        require(newOwner != address(0), "SubscriptionRegistry: new owner is the zero address");
        emit OwnershipTransferred(owner, newOwner);
        owner = newOwner;
    }
}
