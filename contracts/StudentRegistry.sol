// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract StudentRegistry {
    // 1. State variables
    uint256 public studentCount;                    // simple counter
    address public admin;                           // owner/admin
    string public schoolName = "Web3 University";   // string state var

    // 2. Enum
    enum Status { Applied, Enrolled, Graduated, Dropped }

    // 3. Struct
    struct Student {
        string name;
        uint8 age;
        uint256 rollNumber;
        Status status;              // using enum
        bool isActive;
    }

    // 4. Mapping
    mapping(address => Student) public students;            // student by wallet
    mapping(uint256 => address) public rollToAddress;       // reverse lookup

    // 5. Event
    event StudentAdded(
        address indexed studentAddress,
        string name,
        uint256 rollNumber,
        Status status
    );

    event StatusUpdated(
        address indexed studentAddress,
        Status oldStatus,
        Status newStatus
    );

    // 6. Custom error (modern gas-efficient alternative to require string)
    error NotAdmin();
    error AlreadyRegistered();
    error InvalidAge();

    // 7. Modifier
    modifier onlyAdmin() {
        if (msg.sender != admin) revert NotAdmin();
        _;
    }

    // 8. Constructor
    constructor() {
        admin = msg.sender;
        studentCount = 0;
    }

    // Function to register a new student
    function registerStudent(
        address studentAddr,
        string memory _name,
        uint8 _age,
        uint256 _rollNumber
    ) external onlyAdmin {
        if (students[studentAddr].rollNumber != 0) revert AlreadyRegistered();
        if (_age < 16 || _age > 40) revert InvalidAge();

        Student memory newStudent = Student({
            name: _name,
            age: _age,
            rollNumber: _rollNumber,
            status: Status.Applied,
            isActive: true
        });

        students[studentAddr] = newStudent;
        rollToAddress[_rollNumber] = studentAddr;

        studentCount++;

        emit StudentAdded(studentAddr, _name, _rollNumber, Status.Applied);
    }

    // Update student status
    function updateStatus(address studentAddr, Status newStatus) external onlyAdmin {
        Student storage stu = students[studentAddr];

        // basic check (you can add more)
        if (stu.rollNumber == 0) revert("Student not found");

        Status old = stu.status;
        stu.status = newStatus;

        emit StatusUpdated(studentAddr, old, newStatus);
    }

    // 9. View function (example of getter)
    function getStudentInfo(address studentAddr)
        external
        view
        returns (string memory name, uint8 age, Status status, bool active)
    {
        Student memory stu = students[studentAddr];
        return (stu.name, stu.age, stu.status, stu.isActive);
    }

    // Pure function example (no state read/write)
    function calculateScholarship(uint256 _marks) external pure returns (uint256) {
        if (_marks >= 90) return 10000 ether;
        if (_marks >= 75) return 5000 ether;
        return 0;
    }
}