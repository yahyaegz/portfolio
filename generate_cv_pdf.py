import os
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
)
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT, TA_JUSTIFY

def generate_cv(output_path):
    # A4 is 595.27 x 841.89 points
    # Margins: 28pt top/bottom, 32pt left/right
    doc = SimpleDocTemplate(
        output_path,
        pagesize=A4,
        leftMargin=32,
        rightMargin=32,
        topMargin=26,
        bottomMargin=26
    )

    primary_color = colors.HexColor("#0f172a")     # Dark Slate
    accent_color = colors.HexColor("#0284c7")      # Rich Blue/Cyan Accent
    text_color = colors.HexColor("#1e293b")        # Deep Charcoal
    muted_color = colors.HexColor("#475569")       # Slate Muted
    line_color = colors.HexColor("#cbd5e1")        # Light Gray Line

    styles = getSampleStyleSheet()

    name_style = ParagraphStyle(
        'NameStyle',
        fontName='Helvetica-Bold',
        fontSize=18,
        leading=21,
        alignment=TA_CENTER,
        textColor=primary_color
    )

    subtitle_style = ParagraphStyle(
        'SubtitleStyle',
        fontName='Helvetica-Bold',
        fontSize=9.5,
        leading=12,
        alignment=TA_CENTER,
        textColor=accent_color
    )

    contact_style = ParagraphStyle(
        'ContactStyle',
        fontName='Helvetica',
        fontSize=8,
        leading=11,
        alignment=TA_CENTER,
        textColor=muted_color
    )

    section_heading = ParagraphStyle(
        'SectionHeading',
        fontName='Helvetica-Bold',
        fontSize=10,
        leading=12,
        textColor=primary_color,
        spaceAfter=2,
    )

    body_style = ParagraphStyle(
        'BodyStyle',
        fontName='Helvetica',
        fontSize=8,
        leading=10.5,
        alignment=TA_JUSTIFY,
        textColor=text_color
    )

    bullet_style = ParagraphStyle(
        'BulletStyle',
        fontName='Helvetica',
        fontSize=7.8,
        leading=10,
        leftIndent=10,
        firstLineIndent=-7,
        textColor=text_color
    )

    role_title_style = ParagraphStyle(
        'RoleTitleStyle',
        fontName='Helvetica-Bold',
        fontSize=8.5,
        leading=11,
        textColor=text_color
    )

    date_loc_style = ParagraphStyle(
        'DateLocStyle',
        fontName='Helvetica-Bold',
        fontSize=8,
        leading=11,
        alignment=TA_RIGHT,
        textColor=muted_color
    )

    story = []

    # Header
    story.append(Paragraph("YAHYA EL GZOULI", name_style))
    story.append(Spacer(1, 2))
    story.append(Paragraph("Final-Year Engineering Student — Artificial Intelligence (ML/DL/NLP) &amp; Full-Stack / DevOps", subtitle_style))
    story.append(Spacer(1, 3))
    
    contact_text = (
        'Oujda, Morocco &nbsp;|&nbsp; '
        '+212 654 495 827 &nbsp;|&nbsp; '
        '<a href="mailto:yahyaegz@gmail.com"><font color="#0284c7"><u>yahyaegz@gmail.com</u></font></a> &nbsp;|&nbsp; '
        '<a href="https://www.linkedin.com/in/yahya-el-gzouli-99536b331"><font color="#0284c7"><u>LinkedIn</u></font></a> &nbsp;|&nbsp; '
        '<a href="https://github.com/Savagey7ya"><font color="#0284c7"><u>github.com/Savagey7ya</u></font></a>'
    )
    story.append(Paragraph(contact_text, contact_style))
    story.append(Spacer(1, 6))

    def add_section(title):
        story.append(Paragraph(title.upper(), section_heading))
        story.append(HRFlowable(width="100%", thickness=0.8, color=accent_color, spaceBefore=1, spaceAfter=4))

    # Professional Summary
    add_section("Professional Summary")
    summary_text = (
        "Final-year Computer Engineering student at EHEI, combining dual expertise in Artificial Intelligence (ML, DL, NLP) "
        "and Full-Stack / DevOps Engineering. Experienced in designing distributed architectures (Microservices, Clean Architecture, DDD), "
        "performance optimization (25% reduction in SQL latency, +30% execution speed), and CI/CD automation in Agile/Scrum environments. "
        "Seeking a 6-month End-of-Studies Internship (PFE) starting February 2027 to design scalable AI and software solutions."
    )
    story.append(Paragraph(summary_text, body_style))
    story.append(Spacer(1, 6))

    # Professional Experience
    add_section("Professional Experience")
    
    experiences = [
        (
            "Software Engineering &amp; Project Management Intern | <font color='#0284c7'><b>Agence Digitale FCPO</b></font>",
            "06/2026 – Present (Oujda, Morocco)",
            [
                "Architected and deployed modular web and mobile applications using React, Symfony, and React Native following SOLID and Clean Architecture principles.",
                "Led Agile/Scrum ceremonies, conducted code reviews under GitFlow, and automated CI/CD pipelines with unit testing and Docker containerization."
            ]
        ),
        (
            "Artificial Intelligence Intern | <font color='#0284c7'><b>Code Alpha</b></font>",
            "06/2026 – 07/2026 (Remote)",
            [
                "Designed, trained, and evaluated Machine Learning and Deep Learning models in Python for analytical and predictive data stream processing.",
                "Performed feature engineering, hyperparameter tuning, and industrialized inference pipelines exposed via REST APIs."
            ]
        ),
        (
            "Full-Stack Software Engineer | <font color='#0284c7'><b>Cactus Leather London</b></font>",
            "05/2026 – 06/2026 (London, UK / Remote)",
            [
                "Integrated secure multi-currency payment gateways (resilient transactional webhook handling) and strengthened financial workflow security.",
                "Optimized technical SEO, application rendering, and Core Web Vitals, reducing initial load time and improving user retention."
            ]
        ),
        (
            "Full-Stack Developer Intern | <font color='#0284c7'><b>Codveda Technologies</b></font>",
            "03/2026 – 04/2026 (India / Remote)",
            [
                "Developed dynamic interfaces using React 18 interfaced with secure Node.js / Express REST APIs and modeled relational schemas in PostgreSQL."
            ]
        ),
        (
            "Freelance Full-Stack Developer | <font color='#0284c7'><b>AirBabouche &amp; My Rock Attitude</b></font>",
            "04/2025 – 05/2025 (Morocco)",
            [
                "Architected a React / Node.js platform (+30% performance), implemented RBAC/JWT access control, and reduced SQL latency by 25% via indexing."
            ]
        )
    ]

    for title, date_loc, bullets in experiences:
        row = [
            Paragraph(title, role_title_style),
            Paragraph(date_loc, date_loc_style)
        ]
        t = Table([row], colWidths=[370, 161])
        t.setStyle(TableStyle([
            ('VALIGN', (0,0), (-1,-1), 'TOP'),
            ('LEFTPADDING', (0,0), (-1,-1), 0),
            ('RIGHTPADDING', (0,0), (-1,-1), 0),
            ('TOPPADDING', (0,0), (-1,-1), 0),
            ('BOTTOMPADDING', (0,0), (-1,-1), 1),
        ]))
        story.append(t)
        for b in bullets:
            story.append(Paragraph(f"&bull;&nbsp;&nbsp;{b}", bullet_style))
        story.append(Spacer(1, 3))

    story.append(Spacer(1, 3))

    # Technical Projects
    add_section("Technical Projects")
    projects = [
        (
            "AI Maestro: Deep Learning Neural Symphony Engine | <font color='#475569'>Stack: Python, PyTorch, FastAPI, React 18, WebAudio</font>",
            [
                "Trained a sequence-to-sequence Transformer model from scratch in PyTorch on the MAESTRO dataset to synthesize polyphonic MIDI arrangements.",
                "Built an asynchronous FastAPI backend coupled with a real-time 60 FPS spectral visualizer using React 18, WebAudio API, and HTML5 Canvas."
            ]
        ),
        (
            "SpotFinder: Microservices Parking SaaS | <font color='#475569'>Stack: Node.js, Spring Boot, React 18, Prisma, PostgreSQL, Docker</font>",
            [
                "Developed a microservices telemetry platform combining Node.js and Spring Boot to manage real-time reservations and atomic locks.",
                "Deployed a containerized architecture (Docker Compose) behind an NGINX reverse proxy with automated GitHub Actions CI/CD workflows."
            ]
        ),
        (
            "Cliniko: Hospital &amp; Medical Practice Platform | <font color='#475569'>Stack: Spring Boot, Spring Security, .NET 8, Next.js, PostgreSQL</font>",
            [
                "Designed a hospital management system using Spring Boot / .NET 8 and Next.js featuring multi-role JWT authentication, scheduling, and medical auditing.",
                "Implemented following Clean Architecture and Domain-Driven Design (DDD) principles with Hibernate JPA / EF Core and PostgreSQL."
            ]
        ),
        (
            "Multi-Stage DevOps CI/CD &amp; Observability Platform | <font color='#475569'>Stack: Docker, Jenkins, Ansible, SonarQube, Prometheus, Grafana</font>",
            [
                "Configured an 8-stage CI/CD pipeline in Jenkins integrating SonarQube Quality Gate, Docker containerization, and Ansible orchestration.",
                "Monitored container metrics, alerts, and system high availability in real time via Prometheus and Grafana."
            ]
        )
    ]

    for title, bullets in projects:
        story.append(Paragraph(title, role_title_style))
        for b in bullets:
            story.append(Paragraph(f"&bull;&nbsp;&nbsp;{b}", bullet_style))
        story.append(Spacer(1, 2.5))

    story.append(Spacer(1, 3))

    # Education
    add_section("Education")
    edu_list = [
        ("&bull;&nbsp;&nbsp;<b>State Engineering Degree in Computer Engineering (Final Year)</b> | EHEI Oujda", "2023 – Present (Oujda, Morocco)"),
        ("&bull;&nbsp;&nbsp;<b>Preparatory Classes for Engineering Schools (CPGE MP: Math &amp; Physics)</b> | Lycée Omar Ibn Abdelaziz", "2020 – 2022 (Oujda, Morocco)")
    ]
    for edu_title, edu_date in edu_list:
        row = [
            Paragraph(edu_title, role_title_style),
            Paragraph(edu_date, date_loc_style)
        ]
        t = Table([row], colWidths=[370, 161])
        t.setStyle(TableStyle([
            ('VALIGN', (0,0), (-1,-1), 'TOP'),
            ('LEFTPADDING', (0,0), (-1,-1), 0),
            ('RIGHTPADDING', (0,0), (-1,-1), 0),
            ('TOPPADDING', (0,0), (-1,-1), 0),
            ('BOTTOMPADDING', (0,0), (-1,-1), 1),
        ]))
        story.append(t)
    story.append(Spacer(1, 5))

    # Technical Skills
    add_section("Technical Skills")
    skills_data = [
        "&bull;&nbsp;&nbsp;<b>AI &amp; Data Science:</b> Machine Learning, Deep Learning, NLP, LLMs, Transformers, PyTorch, Scikit-Learn, Feature Engineering, Python 3",
        "&bull;&nbsp;&nbsp;<b>Web &amp; Mobile:</b> JavaScript (ES6+), TypeScript, React 18, Next.js, React Native, Tailwind CSS, HTML5 Canvas, WebAudio API",
        "&bull;&nbsp;&nbsp;<b>Backend &amp; Architecture:</b> Java, Spring Boot, Spring Cloud, Spring Security, C#, .NET 8 / ASP.NET Core, Node.js, Express, FastAPI, PHP, Symfony, Microservices, REST APIs, JWT",
        "&bull;&nbsp;&nbsp;<b>Databases &amp; ORM:</b> PostgreSQL, MySQL, SQL Optimization, Prisma ORM, Hibernate JPA, Entity Framework Core",
        "&bull;&nbsp;&nbsp;<b>DevOps &amp; Methodologies:</b> Docker, Docker Compose, Jenkins, GitHub Actions, Ansible, Linux, NGINX, Prometheus, Grafana, SonarQube, Clean Architecture, SOLID, DDD, Agile/Scrum"
    ]
    for sk in skills_data:
        story.append(Paragraph(sk, bullet_style))
        story.append(Spacer(1, 1))

    story.append(Spacer(1, 4))

    # Certificates & Languages
    add_section("Certificates &amp; Languages")
    cert_text = (
        "&bull;&nbsp;&nbsp;<b>Certificates:</b> Meta Full-Stack Developer (Meta) &bull; IBM Python for Data Science, AI &amp; Development (IBM) "
        "&bull; HackerRank Verified (SQL, Node.js, React) &bull; Code Alpha AI"
    )
    lang_text = (
        "&bull;&nbsp;&nbsp;<b>Languages:</b> French (Fluent / Bilingual) &bull; English (Professional &amp; Technical) &bull; Arabic (Native)"
    )
    story.append(Paragraph(cert_text, bullet_style))
    story.append(Spacer(1, 1.5))
    story.append(Paragraph(lang_text, bullet_style))

    doc.build(story)
    print(f"CV successfully generated at {output_path}")

if __name__ == '__main__':
    target = os.path.join(os.path.dirname(__file__), 'public', 'yahya_el_gzouli_cv_en.pdf')
    generate_cv(target)
