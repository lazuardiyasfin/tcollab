# Architecture 

## Database Schema

This project specifically use PostgreSQL with Drizzle ORM. The database schema is described by this ERD below:

```mermaid
erDiagram 
    direction LR
    users ||--o{ applications : makes
    users ||--o{ recruitments : creates
    users ||--o{ notifications : receives
    users ||--|| profiles : has
    users {
        int id PK "Generated as identity"
        varchar(320) email UK
        text password_hash
        text? refresh_token
        timestamptz created_at
        timestamptz updated_at
    }

    profiles {
        int user_id PK, FK
        text full_name
        text? profile_picture_path
        text? bio
        varchar(25)? phone_number 
        text[] skills "Default []"
        jsonb social_links "Default {}"
        boolean is_open_to_team "Default false"
        timestamptz created_at
        timestamptz updated_at
    }

    applications {
        int id PK
        int applicant_id FK "UK with recruitment_id"
        int recruitment_id FK "UK with applicant_id"
        text resume_path
        text? note
        text applied_role
        application_status status "pending, accepted, rejected"
        timestamptz created_at
        timestamptz updated_at
    }

    recruitments ||--o{ applications : has
    recruitments {
        int id PK
        int creator_id FK
        text title
        text description
        recruitment_status status "open, closed"
        text[] tags "Default []"
        text[] required_roles "Default []"
        timestamptz created_at
        timestamptz updated_at
    }

    notifications {
        int id PK
        int user_id FK
        notification_event_type event_type 
        "new_application, 
        application_status_changed"
        jsonb payload
        timestamptz created_at
        timestamptz? email_sent_at
        timestamptz? read_at
    }
```

