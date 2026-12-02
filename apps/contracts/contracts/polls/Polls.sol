// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {PqcGate} from "../pq/PqcGate.sol";
import {TextParts} from "../pq/TextParts.sol";

/// @title Polls
/// @notice Community polls where each vote is signed in QoreX with the voter's
///         post-quantum (ML-DSA-87) key and checked on chain. One vote per
///         account per poll; a later vote replaces the earlier one.
contract Polls {
    /// @notice The Cosmos chain id QoreX binds into every signed text.
    string public constant COSMOS_CHAIN_ID = "qorechain-diana";

    uint256 public constant MIN_OPTIONS = 2;
    uint256 public constant MAX_OPTIONS = 8;
    uint256 public constant MAX_QUESTION_BYTES = 200;
    uint256 public constant MAX_OPTION_BYTES = 60;
    uint256 public constant MAX_DURATION = 30 days;
    uint256 public constant MAX_POLLS_PER_DAY = 5;
    /// @notice A signed vote may be valid for at most this long.
    uint256 public constant MAX_SIGNATURE_LIFETIME = 1 hours;

    struct Poll {
        address creator;
        uint64 endTime;
        uint64 snapshotHeight;
        uint64 createdAt;
        string question;
        string[] options;
    }

    uint256 public pollCount;
    mapping(uint256 => Poll) private _polls;
    /// @notice The option a voter chose, plus one (0 means no vote).
    mapping(uint256 => mapping(address => uint256)) public choiceOf;
    mapping(uint256 => address[]) private _voters;
    mapping(address => mapping(uint256 => bool)) public usedNonce;
    mapping(address => mapping(uint256 => uint256)) public pollsOn;

    event PollCreated(uint256 indexed id, address indexed creator, uint64 endTime, uint64 snapshotHeight);
    event Voted(uint256 indexed pollId, address indexed voter, uint256 option, bytes32 keyHash);

    error TooFewOptions();
    error TooManyOptions();
    error TextTooLong();
    error EndInPast();
    error EndTooFar();
    error PollNotFound();
    error PollClosed();
    error BadOption();
    error NonceUsed();
    error DailyPollLimit();
    error Expired();
    error ExpiryTooFar();

    /// @notice Opens a poll; the stake snapshot is the current block height.
    function createPoll(string calldata question, string[] calldata options, uint64 endTime)
        external
        returns (uint256 id)
    {
        if (options.length < MIN_OPTIONS) revert TooFewOptions();
        if (options.length > MAX_OPTIONS) revert TooManyOptions();
        _checkLength(bytes(question).length, MAX_QUESTION_BYTES);
        for (uint256 i = 0; i < options.length; i++) {
            _checkLength(bytes(options[i]).length, MAX_OPTION_BYTES);
        }
        if (endTime <= block.timestamp) revert EndInPast();
        if (endTime > block.timestamp + MAX_DURATION) revert EndTooFar();

        uint256 day = block.timestamp / 1 days;
        if (pollsOn[msg.sender][day] >= MAX_POLLS_PER_DAY) revert DailyPollLimit();
        pollsOn[msg.sender][day] += 1;

        id = ++pollCount;
        Poll storage p = _polls[id];
        p.creator = msg.sender;
        p.endTime = endTime;
        p.snapshotHeight = uint64(block.number);
        p.createdAt = uint64(block.timestamp);
        p.question = question;
        for (uint256 i = 0; i < options.length; i++) {
            p.options.push(options[i]);
        }
        emit PollCreated(id, msg.sender, endTime, p.snapshotHeight);
    }

    /// @notice Records `voter`'s choice if `pqSignature` is the voter's current
    ///         post-quantum key signing the vote text for exactly these values.
    function castVote(
        uint256 pollId,
        uint256 option,
        address voter,
        uint256 nonce,
        uint64 expiry,
        bytes calldata pqSignature
    ) external {
        Poll storage p = _poll(pollId);
        if (block.timestamp >= p.endTime) revert PollClosed();
        if (option >= p.options.length) revert BadOption();
        if (block.timestamp > expiry) revert Expired();
        if (expiry > block.timestamp + MAX_SIGNATURE_LIFETIME) revert ExpiryTooFar();
        if (usedNonce[voter][nonce]) revert NonceUsed();

        bytes memory text = voteText(pollId, option, voter, nonce, expiry);
        bytes32 keyHash = PqcGate.check(voter, COSMOS_CHAIN_ID, text, pqSignature);

        usedNonce[voter][nonce] = true;
        if (choiceOf[pollId][voter] == 0) _voters[pollId].push(voter);
        choiceOf[pollId][voter] = option + 1;
        emit Voted(pollId, voter, option, keyHash);
    }

    /// @notice The exact text a voter signs in QoreX for this vote.
    function voteText(uint256 pollId, uint256 option, address voter, uint256 nonce, uint64 expiry)
        public
        view
        returns (bytes memory)
    {
        return TextParts.pollVote(block.chainid, address(this), pollId, option, voter, nonce, expiry);
    }

    function getPoll(uint256 pollId)
        external
        view
        returns (
            address creator,
            string memory question,
            string[] memory options,
            uint64 endTime,
            uint64 snapshotHeight,
            uint64 createdAt
        )
    {
        Poll storage p = _poll(pollId);
        return (p.creator, p.question, p.options, p.endTime, p.snapshotHeight, p.createdAt);
    }

    /// @notice Every voter in the poll and the option each chose.
    function votesOf(uint256 pollId) external view returns (address[] memory voters, uint256[] memory options) {
        _poll(pollId);
        voters = _voters[pollId];
        options = new uint256[](voters.length);
        for (uint256 i = 0; i < voters.length; i++) {
            options[i] = choiceOf[pollId][voters[i]] - 1;
        }
    }

    function _poll(uint256 pollId) private view returns (Poll storage) {
        if (pollId == 0 || pollId > pollCount) revert PollNotFound();
        return _polls[pollId];
    }

    function _checkLength(uint256 length, uint256 max) private pure {
        if (length == 0 || length > max) revert TextTooLong();
    }
}
