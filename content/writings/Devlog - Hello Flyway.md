---
publish: false
tags:
  - writing
date: 2025-01-02
---
# Flyway?

서비스를 실제로 운영 하기 위해서 DB에서 데이터 모델들을 추적하는 것은 중요하다.

왜 중요함? ... 작성

기존 자바스크립트 진영에서는 ORM에서, prisma와 같이 데이터 모델을 .prisma.scheme인가의 코드로 작성하고 이를 git으로 추적하는 방법으로 

python의 진영에서는 sql-alchemist의 Alembic으로 migration files들을 관리하고 그 변경사항들을 추적했다.

스프링 계열에서는 Flyway라는 것으로 추적한다.

# 사용법

