// All 100 MCQs from ADCA — Practice MCQ Set (Module 1 to 4)
const SUB = 'ADCA';
const C1 = 'Module 1: Computer Fundamentals';
const C2 = 'Module 2: Computer Hardware';
const C3 = 'Module 3: Computer Software';
const C4 = 'Module 4: Operating System';

const T1 = '1. Low Level';
const T2 = '2. Moderate Level';
const T3 = '3. High Level';

const q = (chapter, topic, text, options, ansLetter) => ({
  subject: SUB,
  chapter,
  topic,
  text,
  options,
  correct: 'abcd'.indexOf(ansLetter.toLowerCase()),
  marks: 1,
  negative: 0
});

module.exports = [
  // MODULE 1 — COMPUTER FUNDAMENTALS
  // LOW LEVEL
  q(C1, T1, 'Q1. What is a computer basically defined as?', ['A device that only stores data', 'An electronic device that accepts, processes, stores and outputs data', 'A device used only for entertainment', 'A mechanical calculator'], 'B'),
  q(C1, T1, 'Q2. Which of the following best describes “data”?', ['Processed information', 'Raw, unprocessed facts and figures', 'A type of hardware', 'An output device'], 'B'),
  q(C1, T1, 'Q3. The full form of “COMPUTER” is commonly expanded as:', ['Common Oriented Machine Particularly Used for Technical and Educational Research', 'Central Office Machine Purely Used for Technical Education Research', 'Computer Operated Machine for Technical Education and Research', 'Common Operating Machine for Educational Research'], 'A'),
  q(C1, T1, 'Q4. Which of the following is a characteristic of a computer?', ['Diligence', 'Laziness', 'Forgetfulness', 'Inconsistency'], 'A'),
  q(C1, T1, 'Q5. Which generation of computers used transistors?', ['First generation', 'Second generation', 'Third generation', 'Fourth generation'], 'B'),
  q(C1, T1, 'Q6. Computers are classified by size into which of the following categories?', ['Micro, Mini, Mainframe, Supercomputer', 'Analog, Digital, Hybrid', 'System, Application', 'Input, Output'], 'A'),
  q(C1, T1, 'Q7. Which of the following is an example of a microcomputer?', ['Supercomputer', 'Personal Computer (PC)', 'Mainframe', 'Hybrid computer'], 'B'),
  q(C1, T1, 'Q8. A computer system is mainly composed of which components?', ['Hardware and software', 'Only hardware', 'Only software', 'Only input devices'], 'A'),

  // MODERATE LEVEL
  q(C1, T2, 'Q9. Which classification of computers is based on purpose?', ['General purpose and Special purpose computers', 'Analog and Digital computers', 'Micro and Mini computers', 'Input and Output computers'], 'A'),
  q(C1, T2, 'Q10. Which of the following best explains the “speed” characteristic of a computer?', ['It can perform calculations in fractions of a second', 'It never makes mistakes', 'It requires human supervision at every step', 'It cannot process large data'], 'A'),
  q(C1, T2, 'Q11. Which generation of computers is associated with the use of integrated circuits (ICs)?', ['First generation', 'Second generation', 'Third generation', 'Fourth generation'], 'C'),
  q(C1, T2, 'Q12. Which of the following best defines “accuracy” as a characteristic of computers?', ['Computers can never produce wrong results if input and instructions are correct', 'Computers always make errors', 'Computers cannot calculate', 'Computers depend on mood'], 'A'),
  q(C1, T2, 'Q13. A computer that processes data only in digital form (0s and 1s) is called:', ['Analog computer', 'Digital computer', 'Hybrid computer', 'Mechanical computer'], 'B'),
  q(C1, T2, 'Q14. Which of the following is an advantage of using computers?', ['High storage capacity and fast processing', 'High error rate', 'Requires no electricity', 'Cannot store data'], 'A'),
  q(C1, T2, 'Q15. History of computer development traces back to early calculating devices such as:', ['Abacus', 'Monitor', 'Printer', 'Keyboard'], 'A'),
  q(C1, T2, 'Q16. Which classification of computers is based on how they process data (continuous or discrete)?', ['Analog, Digital, Hybrid', 'Micro, Mini, Mainframe', 'General, Special', 'Input, Output'], 'A'),
  q(C1, T2, 'Q17. A “Mainframe” computer is typically used by:', ['Large organizations for bulk data processing', 'A single home user for gaming', 'Only for scientific calculators', 'Only for printing documents'], 'A'),

  // HIGH LEVEL
  q(C1, T3, "Q18. A hospital needs a computer to continuously monitor a patient's vital signs (continuous signals) and also generate digital reports. Which type of computer is most suitable?", ['Analog computer', 'Digital computer', 'Hybrid computer', 'Mainframe only'], 'C'),
  q(C1, T3, 'Q19. Which of the following correctly lists computer generations in order of evolution?', ['Vacuum tube → Transistor → IC → Microprocessor', 'Transistor → Vacuum tube → Microprocessor → IC', 'IC → Microprocessor → Vacuum tube → Transistor', 'Microprocessor → Transistor → IC → Vacuum tube'], 'A'),
  q(C1, T3, 'Q20. A small business wants an affordable computer for billing and basic office work, not requiring supercomputer-level power. Which classification (by size) is most suitable?', ['Supercomputer', 'Mainframe', 'Microcomputer', 'Mini computer with distributed processing only'], 'C'),
  q(C1, T3, 'Q21. Why is understanding the components of a computer system important for a technician?', ['It helps in identifying, assembling, and troubleshooting hardware and software issues', 'It has no relevance to fixing computers', 'It only helps in typing faster', 'It is only useful for painting the computer case'], 'A'),
  q(C1, T3, 'Q22. A weather research institute needs a computer capable of performing trillions of calculations per second for climate modeling. Which type of computer fits this requirement by size classification?', ['Microcomputer', 'Supercomputer', 'Mini computer', 'Analog computer'], 'B'),
  q(C1, T3, 'Q23. Which statement best explains why computers are considered “versatile”?', ['They can perform a wide variety of tasks across different fields', 'They can only be used for gaming', 'They cannot be reprogrammed', 'They work only with printed documents'], 'A'),
  q(C1, T3, 'Q24. A bank uses computers for special dedicated tasks like ATM transactions. This is an example of classification based on:', ['Purpose (Special purpose computer)', 'Size (Supercomputer)', 'Data processing (Hybrid computer)', 'Power supply'], 'A'),
  q(C1, T3, 'Q25. Which of the following best summarizes the evolution of computers from the first to the fourth generation?', ['Increasing size and decreasing speed', 'Decreasing size, increasing speed and reliability with advancing technology', 'No change in speed or size across generations', 'Computers became mechanical again'], 'B'),

  // MODULE 2 — COMPUTER HARDWARE
  // LOW LEVEL
  q(C2, T1, 'Q26. Which of the following is an input device?', ['Monitor', 'Mouse', 'Printer', 'Speaker'], 'B'),
  q(C2, T1, 'Q27. Which of the following is an output device?', ['Keyboard', 'Scanner', 'Printer', 'Mouse'], 'C'),
  q(C2, T1, 'Q28. What is the main function of a keyboard?', ['To display output', 'To enter data and commands into the computer', 'To store data permanently', 'To supply power'], 'B'),
  q(C2, T1, 'Q29. Which device is used to produce a hard copy (printed) output?', ['Monitor', 'Printer', 'Speaker', 'Mouse'], 'B'),
  q(C2, T1, 'Q30. Which of the following is a processing device?', ['CPU (Central Processing Unit)', 'Monitor', 'Keyboard', 'Speaker'], 'A'),
  q(C2, T1, 'Q31. Which of the following devices is used to hear sound output from a computer?', ['Headphone', 'Scanner', 'Keyboard', 'Mouse'], 'A'),
  q(C2, T1, 'Q32. RAM is an example of which type of device?', ['Input device', 'Output device', 'Memory device', 'Power device'], 'C'),
  q(C2, T1, 'Q33. Which of the following is a type of mouse based on technology?', ['Optical mouse', 'Printing mouse', 'Storage mouse', 'Display mouse'], 'A'),

  // MODERATE LEVEL
  q(C2, T2, 'Q34. Which of the following is an example of a secondary storage device?', ['Hard Disk Drive (HDD)', 'RAM', 'Cache memory', 'CPU register'], 'A'),
  q(C2, T2, 'Q35. What is the primary function of the motherboard?', ['To connect and allow communication between all computer components', 'To store printed documents', 'To display graphics only', 'To supply sound'], 'A'),
  q(C2, T2, 'Q36. Which device provides temporary battery backup power during a sudden power failure?', ['SMPS', 'UPS', 'Processor', 'Expansion card'], 'B'),
  q(C2, T2, 'Q37. SMPS in a computer system is mainly used for:', ['Converting AC power to the DC power required by internal components', 'Storing data', 'Displaying images', 'Processing input'], 'A'),
  q(C2, T2, 'Q38. Which of the following is used to expand the functionality of a computer, such as adding a graphics card?', ['Expansion card', 'Scanner', 'Headphone', 'Monitor'], 'A'),
  q(C2, T2, 'Q39. A CD (Compact Disc) is primarily used for:', ['Processing data', 'Storing data optically', 'Displaying video only', 'Supplying power'], 'B'),
  q(C2, T2, 'Q40. Which of these typically has a larger storage capacity — a CD or a DVD?', ['CD', 'DVD', 'Both are equal', 'Neither can store data'], 'B'),
  q(C2, T2, 'Q41. A Floppy Disk is an older type of:', ['Input device', 'Removable storage device', 'Output device', 'Power device'], 'B'),
  q(C2, T2, 'Q42. The Processor (CPU) is often called the:', ['Brain of the computer', 'Storage of the computer', 'Input unit', 'Display unit'], 'A'),

  // HIGH LEVEL
  q(C2, T3, 'Q43. A user needs to digitize old printed photographs into the computer. Which input device should be used?', ['Scanner', 'Printer', 'Speaker', 'Monitor'], 'A'),
  q(C2, T3, 'Q44. A computer frequently restarts during power fluctuations, causing data loss. Which device should be installed to prevent this?', ['UPS', 'Scanner', 'Headphone', 'Mouse'], 'A'),
  q(C2, T3, 'Q45. Which pair correctly matches a device with its main category?', ['Monitor — Input device', 'Keyboard — Output device', 'Printer — Output device', 'Mouse — Storage device'], 'C'),
  q(C2, T3, 'Q46. A student wants to transfer a large number of files between two computers that are not connected to a network. Which device is most convenient?', ['Flash Drive', 'Monitor', 'Speaker', 'Motherboard'], 'A'),
  q(C2, T3, 'Q47. Which of the following correctly explains the relationship between RAM and Hard Disk?', ['RAM is temporary memory used while the computer is running; the Hard Disk is permanent storage', 'RAM and Hard Disk both store data permanently', 'RAM is used only for printing', 'Hard Disk is faster but temporary'], 'A'),
  q(C2, T3, "Q48. A computer's motherboard fails. What is the most likely consequence?", ['The computer will not function because the motherboard connects all components', 'Only the monitor will stop working', 'Only the printer will stop working', 'There will be no impact on the computer'], 'A'),
  q(C2, T3, 'Q49. Why might a technician add an expansion card to an older computer?', ['To add new functionality such as improved graphics or additional ports', 'To permanently delete data', 'To reduce processing speed', 'To remove the operating system'], 'A'),
  q(C2, T3, 'Q50. Which of the following best differentiates memory devices from storage devices in general usage terms?', ['Memory (RAM) is fast and temporary; storage (HDD/SSD) is slower and permanent', 'Memory and storage are the same thing', 'Storage is faster than memory', 'Memory is always permanent'], 'A'),

  // MODULE 3 — COMPUTER SOFTWARE
  // LOW LEVEL
  q(C3, T1, 'Q51. What is software?', ['A physical part of the computer', 'A set of programs and instructions that tell a computer what to do', 'An electrical circuit', 'A storage cabinet'], 'B'),
  q(C3, T1, 'Q52. Which of the following is an example of software?', ['Keyboard', 'Monitor', 'MS Word', 'Mouse'], 'C'),
  q(C3, T1, 'Q53. Which of the following is hardware, not software?', ['Windows', 'Linux', 'Printer', 'MS Excel'], 'C'),
  q(C3, T1, 'Q54. Software that cannot be touched but can only be used through instructions is called:', ['A tangible object', 'An intangible component of a computer', 'A storage box', 'A mechanical part'], 'B'),
  q(C3, T1, 'Q55. Which of the following best describes the difference between hardware and software?', ['Hardware is physical; software is a set of instructions/programs', 'Both are physical', 'Both are non-physical', 'There is no difference'], 'A'),
  q(C3, T1, 'Q56. An Operating System is an example of:', ['Hardware', 'System Software', 'Input device', 'Output device'], 'B'),
  q(C3, T1, 'Q57. Which of the following is application software?', ['MS Windows', 'MS Paint', 'BIOS', 'Device driver'], 'B'),
  q(C3, T1, 'Q58. What is required to run any software on a computer?', ['Compatible hardware', 'Only electricity', 'Only a monitor', 'Nothing else is needed'], 'A'),

  // MODERATE LEVEL
  q(C3, T2, 'Q59. Why is software necessary for a computer to function usefully?', ['It provides the instructions that hardware executes to perform tasks', 'It supplies electrical power to the machine', 'It physically connects hardware parts', 'It replaces the need for hardware entirely'], 'A'),
  q(C3, T2, 'Q60. Which pair below is correctly matched?', ['Keyboard — Hardware', 'Linux — Hardware', 'Monitor — Software', 'MS Word — Hardware'], 'A'),
  q(C3, T2, 'Q61. When a user installs an antivirus program, what is being installed?', ['Hardware', 'Software', 'A new motherboard', 'A new processor'], 'B'),
  q(C3, T2, 'Q62. Which of the following can be physically touched and handled?', ['An application program', 'An operating system file', 'A keyboard', "A computer program's code"], 'C'),
  q(C3, T2, 'Q63. System software mainly performs which function?', ['Managing and controlling computer hardware and providing a platform for application software', 'Only entertainment tasks', 'Only word processing', 'Only printing documents'], 'A'),
  q(C3, T2, 'Q64. Which of the following is true about application software?', ['It is designed to help users perform specific tasks like typing, calculations, or browsing', 'It manages only the hardware', 'It cannot be installed or removed', "It has no relation to the user's tasks"], 'A'),
  q(C3, T2, 'Q65. What distinguishes a software “bug” from a hardware fault?', ['A software bug is an error in the program code, while a hardware fault is a physical component failure', 'They are the same thing', 'A software bug can only occur in hardware', 'A hardware fault is fixed by rewriting code'], 'A'),
  q(C3, T2, 'Q66. Which of the following best explains why software needs periodic updates?', ['To fix bugs, improve performance, and add new features or security patches', 'To make the hardware heavier', 'To permanently disable the computer', 'Updates serve no real purpose'], 'A'),
  q(C3, T2, 'Q67. Which type of software directly manages computer hardware and provides services for application software to run?', ['System software (Operating System)', 'Only application software', 'Only utility software', 'Only games'], 'A'),

  // HIGH LEVEL
  q(C3, T3, 'Q68. A user clicks “Print” in a word processor and the printer produces a document. What does this best illustrate?', ['Hardware and software working together to complete a task', 'Software functioning without any hardware', 'Hardware functioning without any instructions', 'A malfunction in the system'], 'A'),
  q(C3, T3, 'Q69. Which statement best explains why software cannot be physically touched, while hardware can?', ['Software is a set of coded instructions/data, whereas hardware consists of physical, tangible components', 'Software is made of metal and plastic', 'Software exists only inside the monitor', 'Software is an input device'], 'A'),
  q(C3, T3, "Q70. A computer's physical parts test fine, but a specific application keeps crashing. Where should troubleshooting focus first?", ['The software (the application itself or its compatibility)', "The monitor's screen size", "The keyboard's colour", 'The computer desk'], 'A'),
  q(C3, T3, 'Q71. Which of the following best describes the relationship between hardware and software in a computer system?', ['They function independently and never interact', 'Software provides the instructions that allow hardware to perform useful, meaningful tasks', 'Hardware is simply a type of software', 'Software can operate meaningfully without any hardware at all'], 'B'),
  q(C3, T3, 'Q72. A company wants to automate its billing process. Which of the following would they primarily need to develop or purchase?', ['New hardware only', 'Application software tailored to billing tasks', 'A new keyboard', 'A new monitor'], 'B'),
  q(C3, T3, 'Q73. Why can the same computer hardware run completely different tasks (like gaming, typing, or browsing) at different times?', ['Because different software applications provide different instructions to the same hardware', 'Because the hardware physically changes shape', 'Because hardware has no fixed function', 'Because software has no role in defining tasks'], 'A'),
  q(C3, T3, 'Q74. If an operating system is not installed on a new computer, what is the most likely outcome?', ['The computer cannot effectively manage hardware resources or run application software', 'The computer will run faster than normal', 'The hardware will be permanently damaged', 'Nothing will be affected'], 'A'),
  q(C3, T3, 'Q75. Which of the following best captures the core difference between system software and application software?', ['System software manages the computer itself; application software helps users perform specific tasks', 'They are exactly the same', 'Application software manages hardware directly, and system software is used only for typing', 'System software is always hardware'], 'A'),

  // MODULE 4 — OPERATING SYSTEM
  // LOW LEVEL
  q(C4, T1, 'Q76. What is an Operating System?', ['An input device', 'System software that manages computer hardware and provides an interface for users', 'A type of printer', 'A storage device'], 'B'),
  q(C4, T1, 'Q77. Which of the following is an example of an Operating System?', ['MS Word', 'Windows', 'Printer', 'Keyboard'], 'B'),
  q(C4, T1, 'Q78. Which operating system uses a command-line interface and was widely used on early PCs?', ['MS-DOS', 'Windows 7', 'Solaris', 'Windows Vista'], 'A'),
  q(C4, T1, 'Q79. UNIX is a type of:', ['Operating System', 'Storage device', 'Input device', 'Printer'], 'A'),
  q(C4, T1, 'Q80. Which of the following is an open-source operating system?', ['Windows XP', 'Linux', 'MS-DOS', 'Windows 95'], 'B'),
  q(C4, T1, 'Q81. Which of these belongs to the Microsoft Windows family of operating systems?', ['Solaris', 'UNIX', 'Windows 98', 'Linux'], 'C'),
  q(C4, T1, 'Q82. Solaris is an operating system developed mainly for:', ['Servers and workstations', 'Only gaming laptops', 'Only smartphones', 'Only printers'], 'A'),
  q(C4, T1, 'Q83. Which was one of the earliest graphical Microsoft Windows operating systems among those listed?', ['Windows 95', 'Windows Vista', 'Windows 7', 'Windows XP'], 'A'),

  // MODERATE LEVEL
  q(C4, T2, 'Q84. What is the primary function of an operating system?', ['To manage computer resources (CPU, memory, storage) and provide services to programs and users', 'To manufacture computer hardware', 'To generate electricity for the computer', 'To physically clean the computer'], 'A'),
  q(C4, T2, 'Q85. Which of the following operating systems was widely used in offices during the early 2000s?', ['Windows XP', 'MS-DOS', 'Windows 95', 'UNIX'], 'A'),
  q(C4, T2, 'Q86. Which operating system is known for strong security and is commonly used in servers and enterprise systems, alongside UNIX?', ['Linux', 'MS Paint', 'Notepad', 'Calculator'], 'A'),
  q(C4, T2, 'Q87. Which of the following statements about Windows Vista is correct?', ['It was a Microsoft Windows operating system released after Windows XP', 'It is a type of printer', 'It is a storage device', 'It is an input device'], 'A'),
  q(C4, T2, 'Q88. Which of the following is NOT an operating system?', ['UNIX', 'Linux', 'Scanner', 'Solaris'], 'C'),
  q(C4, T2, 'Q89. Windows 7 is best described as:', ['A Microsoft Windows operating system known for improved performance and interface over Vista', 'A hardware component', 'An input device', 'A type of printer'], 'A'),
  q(C4, T2, 'Q90. Which of the following operating systems is primarily associated with being free and open for anyone to modify its source code?', ['Linux', 'Windows XP', 'MS-DOS', 'Windows Vista'], 'A'),
  q(C4, T2, 'Q91. What was a key limitation of MS-DOS compared to later Windows systems?', ['It used a command-line interface instead of a graphical user interface', 'It could run only on supercomputers', 'It had no relation to Microsoft', 'It required no user input at all'], 'A'),
  q(C4, T2, 'Q92. Which of the following best distinguishes UNIX/Linux from typical MS-DOS use?', ['UNIX/Linux support multi-user, multitasking environments commonly used in servers', 'MS-DOS is more powerful than UNIX for servers', 'UNIX cannot run on any computer', 'MS-DOS is an open-source system like Linux'], 'A'),

  // HIGH LEVEL
  q(C4, T3, 'Q93. A computer has a CPU, memory, storage, and input/output devices, but no operating system installed. What essential capability is missing?', ['Coordinated management of hardware resources and a usable interface for running programs', 'The ability to generate electricity', 'The physical assembly of hardware', 'Nothing is missing'], 'A'),
  q(C4, T3, 'Q94. Which operating-system function is primarily responsible for allocating memory to running programs?', ['Memory management', 'Printing management', 'Screen cleaning', 'Keyboard manufacturing'], 'A'),
  q(C4, T3, 'Q95. A user wants to run multiple programs simultaneously while the system manages CPU time and memory efficiently among them. Which OS capability enables this?', ['Multitasking and resource management', 'Image printing', 'Monitor manufacturing', 'None of the above'], 'A'),
  q(C4, T3, 'Q96. An organization needs a highly stable, secure, multi-user system for running its servers continuously. Which type of operating system would best suit this need?', ['UNIX or Linux', 'MS-DOS', 'Windows 95 alone', 'A calculator app'], 'A'),
  q(C4, T3, 'Q97. Which sequence best represents the general chronological evolution of the listed Microsoft Windows versions?', ['Windows 95 → Windows 98 → Windows XP → Windows Vista → Windows 7', 'Windows 7 → Windows XP → Windows 98 → Windows 95 → Windows Vista', 'Windows Vista → Windows 95 → Windows 7 → Windows XP → Windows 98', 'Windows XP → Windows 95 → Windows Vista → Windows 98 → Windows 7'], 'A'),
  q(C4, T3, 'Q98. A program needs to access a printer connected to the computer. Which software layer generally manages this communication between the application and the hardware?', ['The Operating System', 'The monitor', 'The mouse', 'The keyboard'], 'A'),
  q(C4, T3, 'Q99. Why do businesses often choose Linux over proprietary systems for certain server tasks?', ['It is open-source, customizable, and often free of licensing costs', 'It cannot be modified at all', 'It only works on old MS-DOS machines', 'It requires no operating system concept'], 'A'),
  q(C4, T3, 'Q100. Which statement best summarizes why the choice of operating system matters when setting up a computer system?', ['It determines hardware compatibility, security, user interface, and how efficiently resources are managed', 'The operating system has no impact on how a computer performs', 'Any operating system behaves identically regardless of hardware', 'Operating systems only affect the colour of the screen'], 'A')
];
