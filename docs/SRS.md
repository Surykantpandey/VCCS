# Software Requirements Specification (SRS)

## 1\. Introduction

### 1.1 Project Name

VCCS – Voice Communication Control System

### 1.2 Project Overview

VCCS is a software platform designed to manage, monitor, and record voice communication.

The system allows multiple operators to communicate through shared audio channels. Each channel can include multiple operators. In the initial version, communication will be tested with two operators, with support for additional operators planned for future releases. It records communication events and stores related information such as operator details, channel names, and timestamps.

It also checks the health of recordings and helps identify missing communication records.

The platform includes an investigation workspace where users can search communication events, listen to recordings, view transcripts, and understand what happened during an incident.

AI features will help users generate communication summaries and investigation reports.

### 1.3 Project Purpose

The main purpose of VCCS is to improve communication record management and make incident investigation easier.

The system aims to:

* Record communication events.
* Monitor recording health.
* Identify missing recordings.
* Maintain communication history.
* Support incident investigation.
* Help users understand communication events through AI-assisted summaries.

### 1.4 Intended Use

VCCS is being developed as a simulated aviation-style communication and investigation platform for learning, demonstration, and portfolio purposes.

It is not a certified aviation communication system and is not designed to control real aviation equipment.

## 2\. Problem Statement

### 2.1 Background

Voice communication is important in aviation operations. Controllers and operators use communication systems to exchange important information.

During an incident, investigators may need access to recorded conversations to understand what happened.

However, communication records may sometimes be incomplete, unavailable, or missing.

### 2.2 The Problem

If a communication recording is missing or a recording system is not working properly, investigators may not have all the information they need.

For example:

* A communication event may not have a saved audio recording.
* A recording system may stop working without being noticed.
* Some communication records may be unavailable during an investigation.
* It may be difficult to identify exactly when a recording was lost.
* Investigators may need to search through many recordings manually.
* A transmission may be initiated, but its corresponding audio recording may not be successfully saved.

These problems can make incident investigation more difficult.

### 2.3 Why This Problem Matters

Communication records can help investigators understand the sequence of events during an incident.

If important records are missing, it may take more time to collect and verify available information.

Therefore, systems should not only record communication but also monitor recording health and identify missing records.

### 2.4 Proposed Problem Focus

VCCS focuses on communication evidence integrity.

It aims to help users:

* Monitor recording system health.
* Identify communication events without recordings.
* Track transmission and recording status.
* Organize communication records in a timeline.
* Find relevant recordings during an investigation.

VCCS is designed to support investigation. It does not guarantee that every real-world communication will be captured.

## 3\. Proposed Solution

### 3.1 Our Solution

We propose VCCS, a software platform that helps manage communication records and supports incident investigation.

The system will allow multiple operators to communicate through shared audio channels. It will record communication events, monitor recording status, and identify events where expected audio recordings are missing.

It will also provide a central workspace where users can search, review, and analyze communication records.

### 3.2 How VCCS Will Help

VCCS will provide the following capabilities:

1. Communication Recording

   * Record audio during communication sessions.
   * Store audio files with related event information.
2. Recording Health Monitoring

   * Monitor whether the recording process is working.
   * Show recording failures to users.
3. Missing Recording Detection

   * Identify communication events that do not have an expected audio recording.
   * Highlight these events for investigation.
4. Transmission Verification

   * Track different stages of a communication event.
   * Distinguish between a button press and a successfully transmitted audio event.
5. Incident Investigation

   * Display communication events in a timeline.
   * Allow users to search and play recordings.
   * Show available transcripts with their recordings.
6. AI Assistance

   * Generate summaries of communication records.
   * Help users prepare investigation reports.

### 3.3 Expected Outcome

VCCS aims to make communication records easier to monitor, organize, and investigate.

It will help users identify possible gaps in available evidence and understand communication events more efficiently.

AI-generated information will be treated as assistance only. Original audio recordings will remain the primary evidence.



## 4\. Project Scope

### 4.1 Features Included in the Project

VCCS will include the following main features:

* Operator management
* Live voice communication
* Shared communication channels with multiple operator support
* Push-to-talk (PTT) functionality
* Audio recording
* Communication event history
* Recording health monitoring
* Missing recording detection
* Transmission status tracking
* Speech-to-text transcription
* Communication search
* Incident timeline
* AI-assisted summaries
* Investigation report generation
* Audit logs

### 4.2 Minimum Viable Product (MVP)

The first version of VCCS will focus on the most important features:

* Two operators communicating through one shared browser-based audio channel in the initial MVP.
* Push-to-talk voice communication.
* Audio recording for communication events.
* Operator, channel, and timestamp information.
* Communication event history.
* Recording status monitoring.
* Missing recording detection.
* Basic transcription.
* Audio playback.
* Basic incident timeline.
* Transmission status tracking (PTT, connection, audio transmission and detected failure).
* Evidence completeness indicator.

### 4.3 Future Enhancements

Future versions may include:

* Advanced AI-assisted investigation.
* Natural-language search.
* Communication anomaly detection.
* Advanced system health monitoring.
* Role-based access control.
* Advanced reports and analytics.
* Equipment and fault management.
* AI-generated incident summaries and investigation reports.
* Multiple communication channels and support for additional operators.
* Advanced role-based access control and user permissions.

### 4.4 Features Outside the Project Scope

The current project will not:

* Connect to real aviation radio equipment.
* Control real air traffic communication.
* Make aviation safety decisions.
* Replace certified aviation communication systems.
* Guarantee that every real-world communication is recorded.

VCCS is a simulated software project for demonstration and learning purposes.



## 5\. User Roles

VCCS will support different types of users. Each user will have specific responsibilities.

### 5.1 Operator

An operator will use the system for voice communication.

Responsibilities:

* Join an available communication channel.
* Communicate with other operators.
* Use the Push-to-Talk (PTT) feature.
* View communication history.
* Check basic communication status.
* View the status of their current communication channel.

### 5.2 Supervisor

A supervisor will monitor communication activities and system status.

Responsibilities:

* Monitor active operators.
* View channel status.
* Monitor recording health.
* Identify communication or recording failures.
* Review communication events.
* Review recording availability and evidence completeness.

### 5.3 Investigator

An investigator will review communication records to understand an incident.

Responsibilities:

* Search communication events.
* Listen to recorded audio.
* Review available transcripts.
* View incident timelines.
* Generate investigation reports.
* Manage communication channels and channel access.

### 5.4 Administrator

An administrator will manage users and system settings.

Responsibilities:

* Create and manage user accounts.
* Assign user roles.
* Manage system settings.
* Review audit logs.



## 6\. Functional Requirements

Functional requirements describe the actions that VCCS must perform.

### 6.1 User Management

* FR-01: The system shall allow users to log in.
* FR-02: The system shall support different user roles.
* FR-03: The administrator shall be able to create and manage user accounts.

### 6.2 Voice Communication

* FR-04: The system shall allow two operators to communicate through one shared browser-based audio channel in the initial MVP.
* FR-05: The system shall provide a Push-to-Talk (PTT) feature.
* FR-06: The system shall show the current communication status.
* FR-07: The system shall identify the operators and communication channels involved in an event.

### 6.3 Audio Recording

* FR-08: The system shall record communication audio.
* FR-09: The system shall associate recordings with their communication events.
* FR-10: The system shall store event details such as operator, channel, and timestamp.
* FR-11: The system shall allow authorized users to play recorded audio.

### 6.4 Recording Health Monitoring

* FR-12: The system shall monitor the status of the recording process.
* FR-13: The system shall identify recording failures.
* FR-14: The system shall display recording failures to authorized users.
* FR-15: The system shall preserve event information even if audio recording fails.

### 6.5 Missing Recording Detection

* FR-16: The system shall identify communication events that are expected to have recordings but do not have them.
* FR-17: The system shall mark such events for investigation.
* FR-18: The system shall show the recording status of each communication event.

### 6.6 Transmission Verification

* The system shall record only communication stages that can be observed or verified by the application.
* FR-20: The system shall distinguish between a PTT button press, communication connection status, audio transmission status, and detected transmission failures.
* FR-21: The system shall record detected communication failures with relevant event details and timestamps.

### 6.7 Transcription and Search

* FR-22: The system shall support speech-to-text transcription of available communication recordings.
* FR-23: The system shall link each available transcript to its corresponding audio recording and communication event.
* FR-24: The system shall allow authorized users to search communication events using available transcript text and event information.
* FR-25: The system shall allow users to filter communication events by date range, operator, channel, and recording status.

### 6.8 Incident Investigation

* FR-26: The system shall display communication events in chronological order.
* FR-27: The system shall allow investigators to review recordings and transcripts.
* FR-28: The system may provide AI-assisted summaries based on available communication transcripts and event information when the AI assistance feature is enabled.
* FR-29: The system may allow authorized investigators to generate investigation reports using available communication events, recordings, transcripts, and AI-assisted summaries.
* FR-30: The system shall maintain audit logs of important user actions, including the user, action performed, affected record, and timestamp.



## 7\. Non-Functional Requirements

Non-functional requirements describe how well the system should work.

### 7.1 Security

* NFR-01: Only authorized users shall access the system.
* NFR-02: User passwords shall be stored using a secure, industry-standard password hashing algorithm.NFR-03: Access to recordings shall be controlled by user roles.
* NFR-04: Important user actions shall be recorded in audit logs.

### 7.2 Reliability

* NFR-05: The system shall clearly show recording failures.
* NFR-06: The system shall preserve communication event details even if audio recording fails.
* NFR-07: The system shall mark a recording as successful only after the audio file has been saved successfully and its availability and integrity have been verified.

### 7.3 Performance

* NFR-08: The system should update communication event status within 2 seconds under normal network conditions.
* NFR-09: The system should return search results within 2 seconds for up to 10,000 communication events in the test environment.
* NFR-10: Audio playback should start within a reasonable time under normal network conditions.

### 7.4 Usability

* NFR-11: The interface shall be simple and easy to understand.
* NFR-12: Important recording failures shall be clearly visible.
* NFR-13: Users shall be able to find important features without unnecessary steps.

### 7.5 Maintainability

* NFR-14: The application shall use a modular structure.
* NFR-15: Core system modules shall have automated tests to verify their important functionality.
* NFR-16: Technical documentation shall be maintained with the project.

### 7.6 Privacy

* NFR-17: The system shall clearly notify users when communication recording is active.
* NFR-18: Access to audio recordings and transcripts shall be restricted.
* NFR-19: The system shall follow a defined data retention and deletion policy for communication recordings and related records.



## 8\. System Constraints

System constraints define the technical and practical limitations of the project.

### 8.1 Technical Constraints

* CON-01: The application will be developed as a web-based platform.
* CON-02: The frontend will use React.
* CON-03: The backend will use Node.js and Express.
* CON-04: PostgreSQL will be used for structured data storage.
* CON-05: WebRTC will be used for real-time audio communication.
* CON-06: Socket.IO will be used for WebRTC signaling and real-time application events. Audio communication will be handled by WebRTC.

### 8.2 Hardware Constraints

* CON-07: The development environment shall support development and testing on a computer with an Intel Core i5 processor and 8 GB RAM.
* CON-08: AI and transcription tools should use lightweight models suitable for the available hardware or genuinely free external services. Heavy local models should be avoided.

### 8.3 Cost Constraints

* CON-09: The project shall not depend on paid LLM APIs or paid AI services until the developer secures a job.
* CON-10: Free, open-source, local, or genuinely free-tier tools shall be preferred.
* CON-11: Any free-tier usage limits and possible future charges shall be documented.

### 8.4 Operational Constraints

* CON-12: Live communication will require a working network connection.
* CON-13: The initial MVP will support two operators communicating through one shared browser-based audio channel. Support for additional operators and channels may be introduced in future releases.
* CON-14: The project will use simulated aviation-style communication workflows.
* CON-15: The system will not connect to or control real aviation communication equipment.



## 9\. External Interfaces

This section describes how users and different software components will interact with VCCS.

### 9.1 User Interface

* INT-01: The system shall provide a web-based user interface.
* INT-02: Users shall access the application through a supported web browser.
* INT-03: The interface shall provide separate views for communication, monitoring, and investigation.

### 9.2 Software Interfaces

* INT-04: The React frontend shall communicate with the Node.js backend through APIs.
* INT-05: The backend shall use PostgreSQL to store structured application data.
* INT-06: The backend shall store audio files separately from PostgreSQL and maintain their file references and related metadata in the database.
* INT-07: AI and transcription components shall exchange data with the backend through defined interfaces.

### 9.3 Communication Interfaces

* INT-08: WebRTC shall support real-time audio communication between operators.
* INT-09: Socket.IO shall support real-time signaling and communication status updates.
* INT-10: The deployed application shall use HTTPS for web traffic and secure WebSocket connections (WSS) for real-time application communication.

### 9.4 Audio Interfaces

* INT-11: The application shall use browser audio input to capture microphone audio.
* INT-12: The application shall support audio playback for authorized users.
* INT-13: The system shall associate audio recordings with their communication event records.
* INT-14: The application shall request microphone permission from the browser before capturing audio and shall clearly indicate when microphone access is unavailable.



## 10\. Data Requirements

This section describes the information that VCCS needs to store and manage.

### 10.1 User Data

The system shall store:

* User ID
* Name
* Email address
* Password hash
* User role
* Account status

### 10.2 Operator Data

The system shall store:

* Operator ID
* Operator name
* Channel memberships
* Operator status



### 10.3 – Channel Data

The system shall store:

* Channel ID
* Channel name
* Channel description
* Channel status
* Channel creation time



### 10.4 Communication Event Data

The system shall store:

* Event ID
* Sender information
* Receiver information
* Communication channel
* Event start and end time
* Transmission status
* PTT activation time
* Connection establishment time
* Audio transmission start and end time
* Detected communication failure
* Expected recording status



### 10.5 Audio Recording Data

The system shall store:

* Recording ID
* Related communication event ID
* Audio file location
* Recording start and end time
* Recording status
* Recording file information
* File size
* File format
* File verification status
* File checksum

### 10.6 Transcription Data

The system shall store:

* Transcript ID
* Related recording ID
* Transcribed text
* Transcription status
* Creation time

### 10.7 Recording Health Data

The system shall store:

* Health record ID
* Recording service status
* Health check time
* Detected errors
* Failure information
* Audio storage availability
* Last successful recording time
* Last successful file verification time

### 10.8 Incident Data

The system shall store:

* Incident ID
* Incident title
* Incident description
* Related communication events
* Incident creation time
* Investigation status

### 10.9 Audit Log Data

The system shall store:

* Log ID
* User ID
* Action performed
* Action time
* Related record information
* Affected record type
* Affected record ID
* Action details

### 10.10 Data Integrity

* DATA-01: Every communication event shall have a unique ID.
* DATA-02: Audio recordings shall be linked to their communication events.
* DATA-03: Missing recordings shall not be represented as successful recordings.
* DATA-04: Original audio recordings shall be preserved separately from AI-generated summaries and transcripts.
* DATA-05: Important investigation activities shall be recorded in audit logs.
* DATA-06: Every communication event expected to have a recording shall be checked for recording availability.
* DATA-07: The system shall verify saved audio files before marking them as successfully stored.
* DATA-08: Transcripts and AI-generated summaries shall remain separate from original audio recordings and shall not replace them as primary evidence.



## 11\. Evidence Integrity Rules

These rules define how VCCS will manage communication records and evidence.

### 11.1 Transmission Status

The system shall track different stages of a communication event:

* PTT button pressed
* Transmission request initiated
* Connection established
* Audio transmission started
* Audio transmission ended
* Transmission failed

Pressing the PTT button alone shall not be treated as proof of successful transmission. The system shall record only those transmission stages that can be observed or verified by the application.

### 11.2 Recording Status

* The system shall maintain a clear status for every recording.
* A recording shall be marked as successful only after the audio file is saved and verified.
* Failed recordings shall be clearly identified.
* The system shall not hide recording failures.
* The system shall distinguish between recording process status and saved audio file availability.

### 11.3 Evidence Preservation

* Communication event information shall be preserved even if audio recording fails.
* Original audio files shall be kept separate from transcripts and AI-generated summaries.
* The system shall not silently replace original evidence.

### 11.4 AI Limitations

* AI-generated summaries shall be treated as assistance, not verified facts.
* Transcripts may contain recognition errors.
* Users shall be able to review the original audio.
* AI shall not make aviation safety decisions.

### 11.5 Evidence Completeness

* The system shall show the availability status of expected communication records.
* Missing or incomplete records shall be highlighted.
* An evidence completeness indicator shall show the status of available records.
* The indicator shall not guarantee that every real-world communication was captured.
* The evidence completeness indicator shall be calculated using expected communication events and their verified recording availability.



## 12\. Assumptions and Dependencies

### 12.1 Assumptions

The project is based on the following assumptions:

* ASM-01: Users will have access to a supported web browser.
* ASM-02: Users will have a working microphone and speaker or headphones.
* ASM-03: Users will allow microphone access when required.
* ASM-04: A network connection will be required for live communication. Temporary network interruptions may occur during operation.
* ASM-05: Users will have basic knowledge of operating a web application.

### 12.2 Dependencies

VCCS will depend on the following technologies and services:

* DEP-01: React for the frontend.
* DEP-02: Node.js and Express for the backend.
* DEP-03: PostgreSQL for structured data storage.
* DEP-04: WebRTC for real-time audio communication.
* DEP-05: Socket.IO for signaling and real-time updates.
* DEP-06: The system shall use separate file storage for audio recordings and PostgreSQL for recording references and related metadata.
* DEP-07: The system shall use a suitable browser-supported or lightweight open-source/local speech-to-text solution for transcription.
* DEP-08: AI-assisted features shall use free, open-source, local, or genuinely free-tier tools. Core communication, recording, and investigation features shall not depend on AI services or paid APIs.

### 12.3 Dependency Limitations

* Some browser features may work differently across browsers.
* Network quality may affect live audio communication.
* Speech-to-text accuracy may vary depending on audio quality.
* Free external services may have usage limits or availability restrictions.
* Local AI tools may require additional system resources.



## 13\. Acceptance Criteria

Acceptance criteria define how we will decide whether the main VCCS features are working correctly.

### 13.1 User Management

* AC-01: A registered user can log in with valid credentials.
* AC-02: Users can access features according to their assigned roles.

### 13.2 Voice Communication

* AC-03: Two operators can establish a voice communication session.
* AC-04: Activating PTT shall initiate audio transmission, and releasing PTT shall stop it. The receiving operator's browser shall receive the audio stream.
* AC-05: The system records the correct operator and channel information.

### 13.3 Audio Recording

* AC-06: Audio recordings are saved successfully.
* AC-07: Authorized users can play saved recordings.
* AC-08: Every recording is linked to its communication event.

### 13.4 Recording Health

* AC-09: The system identifies a recording failure during testing.
* AC-10: A failed recording is not marked as successful.
* AC-11: Communication event details remain available after a recording failure.

### 13.5 Missing Recording Detection

* AC-12: The system identifies an event with an expected but missing recording.
* AC-13: The missing recording is clearly highlighted for investigation.

### 13.6 Investigation

* AC-14: Investigators can search communication events.
* AC-15: Communication events appear in chronological order.
* AC-16: Available transcripts can be reviewed with their recordings.
* AC-17: The system can generate a transcript from an available audio recording and link it to the corresponding communication event.
* AC-18: Authorized users can generate an investigation report using available communication event information.

### 13.7 AI Assistance

* AC-19: The system can generate a summary from available communication transcripts when the AI assistance feature is enabled.
* AC-20: AI-generated summaries are clearly identified as AI-generated content.
* AC-21: Users can access the original audio independently of the AI summary.

### 13.8 Documentation and Testing

* AC-22: Important features have documented test cases.
* AC-23: Known limitations are documented.
* AC-24: The project can be installed and run using the setup instructions.



## 14\. Glossary

This section explains important technical terms used in this document.

|Term|Meaning|
|-|-|
|VCCS|Voice Communication Control System|
|PTT|Push-to-Talk, a feature that allows users to transmit audio while pressing a button.|
|WebRTC|A technology that supports real-time audio and video communication through browsers.|
|API|A way for different software components to communicate with each other.|
|PostgreSQL|A database system used to store structured information.|
|Transcript|Written text created from spoken audio.|
|Audio Recording|A saved audio file of a communication event.|
|Recording Health|The operational status of the recording process and the availability and verification status of saved audio files.|
|Transmission|The process of sending audio from one operator to another through a communication channel. A transmission request does not necessarily confirm successful audio delivery.|
|Evidence Integrity|Maintaining communication records with accurate metadata, verified audio availability, traceable changes, and clear identification of missing or incomplete evidence.|
|Incident Timeline|A chronological view of events related to an incident.|
|Audit Log|A record of important actions performed by users or the system.|
|MVP|Minimum Viable Product, the first working version with essential features.|
|AI Summary|A summary generated by an AI tool from available communication information.|
|Socket.IO|A library used for real-time communication between the frontend and backend.|



