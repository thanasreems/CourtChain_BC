// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract JusticeChain {
    struct EvidenceRecord {
        uint256 id;
        string data;
        address submittedBy;
        uint256 submittedAt;
    }

    mapping(uint256 => EvidenceRecord) private evidenceRecords;
    uint256 private recordCount;

    event EvidenceStored(
        uint256 indexed id,
        address indexed submittedBy,
        string data,
        uint256 submittedAt
    );

    function storeEvidence(string memory data) public returns (uint256) {
        require(bytes(data).length > 0, "Evidence data cannot be empty");

        recordCount += 1;

        evidenceRecords[recordCount] = EvidenceRecord({
            id: recordCount,
            data: data,
            submittedBy: msg.sender,
            submittedAt: block.timestamp
        });

        emit EvidenceStored(recordCount, msg.sender, data, block.timestamp);

        return recordCount;
    }

    function getEvidence(uint256 id)
        public
        view
        returns (
            uint256,
            string memory,
            address,
            uint256
        )
    {
        EvidenceRecord memory record = evidenceRecords[id];
        require(record.id != 0, "Evidence record does not exist");

        return (record.id, record.data, record.submittedBy, record.submittedAt);
    }

    function evidenceCount() public view returns (uint256) {
        return recordCount;
    }
}
