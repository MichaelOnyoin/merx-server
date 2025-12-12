
# JavaScript Merxpress Server

This is an express based js server for my Merxpress project (ecommerce website) providing the product and chat apis




## Appendix

Shout to vercel for accommodating express framework on their platform


## Authors

- [@MichaelOnyoin](https://www.github.com/MichaelOnyoin)


## Environment Variables

To run this project, you will need to add the following environment variables to your .env file

`DATABASE_URL`='  '

`OPENAI_APIKEY`='sk-**'


## Deployment

To deploy this project run

Install variables
```bash
  npm i
```
Run express server
```bash
  npm start
```


## Demo

Insert gif or link to demo

<img src="" alt="example image" />
## API Reference

#### Get all products

```http
  GET /products
```

| Parameter | Type     | Description                |
| :-------- | :------- | :------------------------- |
| `api_key` | `string` | **Required**. Your API key |

#### Get products by ID

```http
  GET /products/${id}
```

| Parameter | Type     | Description                       |
| :-------- | :------- | :-------------------------------- |
| `id`      | `string` | **Required**. Id of item to fetch |

#### add(num1, num2)

Takes two numbers and returns the sum.


## License

[MIT](https://choosealicense.com/licenses/mit/)

