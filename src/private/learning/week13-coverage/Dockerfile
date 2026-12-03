FROM maven:3.9.11-eclipse-temurin-21
COPY pom.xml /opt/coverage/pom.xml
COPY src /opt/coverage/src
RUN cp -R /opt/coverage /tmp/coverage && \
    cd /tmp/coverage && mvn -B -Dmaven.repo.local=/opt/dependencies clean test && \
    mvn -B -Dmaven.repo.local=/opt/dependencies org.jacoco:jacoco-maven-plugin:0.8.13:help && \
    (mvn -B -Dmaven.repo.local=/opt/dependencies verify || test -s target/site/jacoco/jacoco.xml) && \
    rm -rf /tmp/coverage && chmod -R a+rX /opt/dependencies /opt/coverage
