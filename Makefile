all: up

certs:
	@./scripts/generate-certs.sh

up: certs
	docker-compose up -d --build

down:
	@docker-compose down -v

re:
	make down && make up

clean:
	@docker-compose -f down
	@-docker network rm `docker network ls -q`
	@-docker network rm $(docker network ls -q --filter type=custom)
	@-docker rmi -f `docker images -qa`
	@-docker volume rm `docker volume ls -q`
	@-docker network rm `docker network ls -q`
	@docker volume prune -f
	@-docker system prune -f
	@echo "clean finished"
	@rm -rf certs elk/*/certs/

.PHONY: up down clean re certs
